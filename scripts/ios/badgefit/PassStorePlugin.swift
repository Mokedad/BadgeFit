import Foundation
import Capacitor
import StoreKit

/**
 * BadgeFit's passes on the App Store (StoreKit 2): the PCT Pass, the Academy Pass and both
 * together. They are non-renewing subscriptions in App Store Connect: bought once, never renewed
 * by Apple, and the server decides when each one ends (12 weeks, or 24 for both). Nothing here
 * decides who holds a pass: every signed transaction goes to the server (POST /api/passes/apple),
 * which checks Apple's signature and keeps it to the account it was bought for.
 * frontend/src/lib/police/passes.js drives it; docs/dev/BADGEFIT_PASSES.md has the setup.
 *
 * Usage from JS:
 *   const store = registerPlugin('PassStore')
 *   await store.products({ ids: ['au.com.badgefit.app.pass.pct', ...] })
 *     -> { products: [{ id, name, price }] }   (price as the App Store shows it, in the buyer's currency)
 *   await store.purchase({ id, accountToken })
 *     -> { status: 'purchased' | 'pending' | 'cancelled', transaction?: <signed JWS> }
 *   await store.restore({ ids })  -> { transactions: [<signed JWS>] }
 */
@objc(PassStorePlugin)
public class PassStorePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PassStorePlugin"
    public let jsName = "PassStore"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "products", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise),
    ]

    @objc func products(_ call: CAPPluginCall) {
        let ids = call.getArray("ids", String.self) ?? []
        Task {
            do {
                let found = try await Product.products(for: ids)
                call.resolve(["products": found.map { ["id": $0.id, "name": $0.displayName, "price": $0.displayPrice] }])
            } catch {
                call.reject("The App Store did not answer: \(error.localizedDescription)")
            }
        }
    }

    @objc func purchase(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { return call.reject("no product") }
        guard let token = call.getString("accountToken").flatMap(UUID.init(uuidString:)) else {
            return call.reject("no account token")
        }
        Task {
            do {
                guard let product = try await Product.products(for: [id]).first else {
                    return call.reject("This pass is not on the App Store yet.")
                }
                let result = try await product.purchase(options: [.appAccountToken(token)])
                switch result {
                case .success(let verification):
                    // The server checks the signature again; this only refuses what StoreKit itself could not verify.
                    guard case .verified(let transaction) = verification else {
                        return call.reject("The App Store could not confirm this purchase.")
                    }
                    await transaction.finish()
                    call.resolve(["status": "purchased", "transaction": verification.jwsRepresentation])
                case .pending:
                    call.resolve(["status": "pending"])   // Ask to Buy, or a payment still being checked.
                case .userCancelled:
                    call.resolve(["status": "cancelled"])
                @unknown default:
                    call.resolve(["status": "cancelled"])
                }
            } catch {
                call.reject("The purchase did not go through: \(error.localizedDescription)")
            }
        }
    }

    /// Every pass this Apple ID bought (Transaction.all includes non-renewing subscriptions),
    /// so a new phone or a reinstall gets them back. The server ignores the ones it already has.
    @objc func restore(_ call: CAPPluginCall) {
        let ids = Set(call.getArray("ids", String.self) ?? [])
        Task {
            try? await AppStore.sync()
            var signed: [String] = []
            for await verification in Transaction.all {
                if case .verified(let transaction) = verification, ids.contains(transaction.productID) {
                    signed.append(verification.jwsRepresentation)
                    await transaction.finish()
                }
            }
            call.resolve(["transactions": signed])
        }
    }

    /// Purchases finished while the app was closed (Ask to Buy approved later, for one) and each
    /// renewal of BadgeFit Monthly arrive here.
    override public func load() {
        Task.detached { [weak self] in
            for await verification in Transaction.updates {
                if case .verified(let transaction) = verification {
                    await transaction.finish()
                    // Kept until the app listens: a monthly renewal often arrives at launch, before it does.
                    self?.notifyListeners("transaction", data: ["transaction": verification.jwsRepresentation], retainUntilConsumed: true)
                }
            }
        }
    }
}
