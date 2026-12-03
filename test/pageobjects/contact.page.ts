import { $, browser } from '@wdio/globals'
import HomePage from './home.page.ts'

/** The "Contact" modal ("New message"): email, name and message fields. */
class ContactPage {
    public get menuToggle() { return $('button.navbar-toggler') }
    public get menu() { return $('#navbarExample') }

    public get modal() { return $('#exampleModal') }
    public get modalTitle() { return $('#exampleModalLabel') }
    public get emailInput() { return $('#recipient-email') }
    public get nameInput() { return $('#recipient-name') }
    public get messageInput() { return $('#message-text') }
    public get sendButton() { return $('#exampleModal .modal-footer button.btn-primary') }
    public get closeButton() { return $('#exampleModal .modal-footer button.btn-secondary') }
    public get closeIcon() { return $('#exampleModal .modal-header button.close') }

    /**
     * On narrow screens the top menu is folded behind the ☰ button.
     * Opens it (like a user would) and waits for it to finish sliding open.
     * Does nothing when the menu is already shown in full.
     */
    public async openMenuIfCollapsed() {
        if (!(await this.menuToggle.isDisplayed())) return
        if ((await this.menu.getAttribute('class')).includes('show')) return

        await this.menuToggle.click()
        await browser.waitUntil(
            async () => {
                const cls = await this.menu.getAttribute('class')
                return cls.includes('show') && !cls.includes('collapsing')
            },
            { timeoutMsg: 'Top menu did not open after clicking the ☰ button' }
        )
    }

    /**
     * Clicks "Contact" in the top menu and waits for the modal to finish opening.
     *
     * The modal fades in, and the site (Bootstrap) ignores "Close" and × until it
     * has finished opening - a little after the fade already looks finished.
     * So this waits for Bootstrap's own "finished opening" state: the same check
     * the site uses to decide whether to accept a close click.
     *
     * Note: this reads Bootstrap's internal state (_isShown, _isTransitioning).
     * If Demoblaze upgrades Bootstrap and these change, this fails with
     * "never finished opening" rather than passing silently.
     */
    public async openModal() {
        await this.openMenuIfCollapsed()
        await HomePage.contactLink.waitForClickable()
        await HomePage.contactLink.click()
        await this.closeButton.waitForClickable()
        await browser.waitUntil(
            async () => browser.execute(() => {
                const jQuery = (window as unknown as {
                    jQuery: (s: string) => { data(key: string): { _isShown?: boolean, _isTransitioning?: boolean } | undefined }
                }).jQuery
                const modal = jQuery('#exampleModal').data('bs.modal')
                return modal?._isShown === true && modal._isTransitioning === false
            }),
            { timeoutMsg: 'The "Contact" modal never finished opening' }
        )
    }

    /**
     * Starts listening for the site's next browser alert. Call it BEFORE the
     * click that triggers the alert, then await the result: it resolves with the
     * alert's text once the alert has been closed with OK, or rejects if no
     * alert appears within `timeoutMs`.
     *
     * WebdriverIO closes alerts automatically when nothing is listening for them,
     * so checking for the alert after the click is too late.
     */
    public nextAlert(timeoutMs = 30000): Promise<string> {
        const alert = new Promise<string>((resolve, reject) => {
            const timer = setTimeout(() => {
                browser.off('dialog', onDialog)
                reject(new Error(`No alert appeared within ${timeoutMs / 1000}s`))
            }, timeoutMs)

            async function onDialog(dialog: { message(): string, accept(): Promise<void> }) {
                clearTimeout(timer)
                const text = dialog.message()
                await dialog.accept()
                resolve(text)
            }
            browser.once('dialog', onDialog)
        })
        // If the test fails before awaiting the alert, don't crash the run
        // with an unhandled rejection. Awaiting it still throws as normal.
        alert.catch(() => {})
        return alert
    }
}

export default new ContactPage()
