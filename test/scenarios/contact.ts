import { browser, expect } from '@wdio/globals'
import HomePage from '../pageobjects/home.page.ts'
import ContactPage from '../pageobjects/contact.page.ts'
import { type Breakpoint, setPageSize } from './home.ts'

/** What the site says after a message has been sent. */
const THANKS = 'Thanks for the message!!'

/**
 * Tests for the "Contact" modal on Demoblaze (https://www.demoblaze.com/index.html):
 * opening it, sending a message and closing it.
 *
 * Note: t3 sends a real message to Demoblaze each run.
 *
 * The same tests run at every breakpoint: each spec in specs/desktop,
 * specs/tablet and specs/mobile calls this function with its own screen size.
 */
export function contactScenario(breakpoint: Breakpoint) {
    describe(`Demoblaze Contact (${breakpoint.name}, ${breakpoint.width}px)`, () => {
        // Once, before all tests: resize the page to this breakpoint's width.
        before(async () => {
            await setPageSize(breakpoint)
        })

        // Before every test, open the home page and wait for the products to load,
        // so each test starts from the same fresh state.
        beforeEach(async () => {
            await HomePage.open()
        })

        // Checks that the page really is shown at this breakpoint's width, so the
        // other tests are testing the right layout.
        it(`t1 - is shown at ${breakpoint.width}px wide`, async () => {
            expect(await browser.execute(() => window.innerWidth)).toBe(breakpoint.width)
        })

        // Clicks "Contact" in the top menu and checks the modal: its title, the
        // email, name and message fields, and the "Send message", "Close" and × buttons.
        it('t2 - opens the "Contact" modal', async () => {
            await ContactPage.openModal()

            await expect(ContactPage.modal).toBeDisplayed()
            await expect(ContactPage.modalTitle).toHaveText('New message')
            await expect(ContactPage.emailInput).toBeDisplayed()
            await expect(ContactPage.nameInput).toBeDisplayed()
            await expect(ContactPage.messageInput).toBeDisplayed()
            await expect(ContactPage.sendButton).toBeClickable()
            await expect(ContactPage.sendButton).toHaveText('Send message')
            await expect(ContactPage.closeButton).toBeClickable()
            await expect(ContactPage.closeButton).toHaveText('Close')
            await expect(ContactPage.closeIcon).toBeClickable()
        })

        // Fills in all three fields, sends the message and checks the site says
        // "Thanks for the message!!" and closes the modal.
        it('t3 - sends a message', async () => {
            await ContactPage.openModal()
            await ContactPage.emailInput.setValue('test@example.com')
            await ContactPage.nameInput.setValue('Test User')
            await ContactPage.messageInput.setValue(`Automated test message (${breakpoint.name})`)

            const alert = ContactPage.nextAlert()
            await ContactPage.sendButton.click()
            expect(await alert).toBe(THANKS)

            await ContactPage.modal.waitForDisplayed({ reverse: true })
            await expect(ContactPage.modal).not.toBeDisplayed()
        })

        // Opens the modal, clicks "Close" at the bottom and checks the modal is gone.
        it('t4 - closes with the "Close" button', async () => {
            await ContactPage.openModal()
            await ContactPage.closeButton.click()

            await ContactPage.modal.waitForDisplayed({ reverse: true })
            await expect(ContactPage.modal).not.toBeDisplayed()
        })

        // Opens the modal, clicks × at the top and checks the modal is gone.
        it('t5 - closes with the × button', async () => {
            await ContactPage.openModal()
            await ContactPage.closeIcon.click()

            await ContactPage.modal.waitForDisplayed({ reverse: true })
            await expect(ContactPage.modal).not.toBeDisplayed()
        })

        // Clicks "Send message" with every field empty. The site should refuse:
        // it must NOT say "Thanks for the message!!", and the modal must stay open
        // so the user can fill it in. (Any other alert, e.g. asking to fill in the
        // fields, counts as refusing.)
        it('t6 - won\'t send an empty message', async () => {
            await ContactPage.openModal()

            const alert = ContactPage.nextAlert(5000).catch(() => null)
            await ContactPage.sendButton.click()
            const alertText = await alert

            expect(alertText).not.toBe(THANKS)
            await expect(ContactPage.modal).toBeDisplayed()
        })
    })
}
