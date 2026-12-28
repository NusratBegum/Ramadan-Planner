import UIKit
import Capacitor
import WebKit

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = AppViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}

/// Capacitor's web view with the swipe to go back.
class AppViewController: CAPBridgeViewController {
    private var navigationProxy: NavigationProxy?

    override func capacitorDidLoad() {
        webView?.allowsBackForwardNavigationGestures = true
        // The web view keeps its delegate weakly, so it is kept here.
        navigationProxy = webView?.navigationDelegate.map(NavigationProxy.init)
        webView?.navigationDelegate = navigationProxy
    }
}

/// Capacitor shows the "No connection" page for every failed load, also for one that a second tap replaced. This drops
/// that one error and hands everything else to Capacitor.
private class NavigationProxy: NSObject, WKNavigationDelegate {
    private let capacitor: WKNavigationDelegate

    init(_ capacitor: WKNavigationDelegate) {
        self.capacitor = capacitor
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code == NSURLErrorCancelled { return }
        capacitor.webView?(webView, didFail: navigation, withError: error)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code == NSURLErrorCancelled { return }
        capacitor.webView?(webView, didFailProvisionalNavigation: navigation, withError: error)
    }

    override func responds(to selector: Selector!) -> Bool {
        super.responds(to: selector) || capacitor.responds(to: selector)
    }

    override func forwardingTarget(for selector: Selector!) -> Any? {
        capacitor
    }
}
