import { browser, expect } from '@wdio/globals'
import HomePage from '../pageobjects/home.page.ts'
import AboutUsPage from '../pageobjects/aboutus.page.ts'
import { type Breakpoint, setPageSize } from './home.ts'

/**
 * Tests for the "About us" modal on Demoblaze (https://www.demoblaze.com/index.html):
 * opening it, playing its video and closing it.
 *
 * The same tests run at every breakpoint: each spec in specs/desktop,
 * specs/tablet and specs/mobile calls this function with its own screen size.
 */
export function aboutUsScenario(breakpoint: Breakpoint) {
    describe(`Demoblaze About us (${breakpoint.name}, ${breakpoint.width}px)`, () => {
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

        // Clicks "About us" in the top menu and checks the modal: its title,
        // the video player and the two ways to close it ("Close" and ×).
        it('t2 - opens the "About us" modal', async () => {
            await AboutUsPage.openModal()

            await expect(AboutUsPage.modal).toBeDisplayed()
            await expect(AboutUsPage.modalTitle).toHaveText('About us')
            await expect(AboutUsPage.videoPlayer).toBeDisplayed()
            await expect(AboutUsPage.closeButton).toBeClickable()
            await expect(AboutUsPage.closeButton).toHaveText('Close')
            await expect(AboutUsPage.closeIcon).toBeClickable()
        })

        // Clicks the video's play button and checks it really plays: not paused,
        // the time moves forward (at least 1 second), and the player shows no error.
        it('t3 - plays the video', async () => {
            await AboutUsPage.openModal()
            await AboutUsPage.playButton.waitForClickable()
            await AboutUsPage.playButton.click()

            await AboutUsPage.waitForVideoToPlay(1)
            const state = await AboutUsPage.getVideoState()
            expect(state.hasError).toBe(false)
            expect(state.paused).toBe(false)
            expect(state.currentTime).toBeGreaterThanOrEqual(1)
        })

        // Opens the modal, clicks "Close" at the bottom and checks the modal is gone.
        it('t4 - closes with the "Close" button', async () => {
            await AboutUsPage.openModal()
            await AboutUsPage.closeButton.click()

            await AboutUsPage.modal.waitForDisplayed({ reverse: true })
            await expect(AboutUsPage.modal).not.toBeDisplayed()
        })

        // Opens the modal, clicks × at the top and checks the modal is gone.
        it('t5 - closes with the × button', async () => {
            await AboutUsPage.openModal()
            await AboutUsPage.closeIcon.click()

            await AboutUsPage.modal.waitForDisplayed({ reverse: true })
            await expect(AboutUsPage.modal).not.toBeDisplayed()
        })
    })
}
