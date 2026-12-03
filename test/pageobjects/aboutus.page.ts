import { $, browser } from '@wdio/globals'
import HomePage from './home.page.ts'

/** The state of the "About us" video, read straight from the browser. */
export interface VideoState {
    paused: boolean
    currentTime: number
    hasError: boolean
}

/** The "About us" modal with its promo video. */
class AboutUsPage {
    public get menuToggle() { return $('button.navbar-toggler') }
    public get menu() { return $('#navbarExample') }

    public get modal() { return $('#videoModal') }
    public get modalTitle() { return $('#videoModalLabel') }
    public get videoPlayer() { return $('#example-video') }
    public get playButton() { return $('#example-video .vjs-big-play-button') }
    public get closeButton() { return $('#videoModal .modal-footer button.btn-secondary') }
    public get closeIcon() { return $('#videoModal .modal-header button.close') }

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
     * Clicks "About us" in the top menu and waits for the modal to finish opening.
     *
     * The modal fades in, and the site (Bootstrap) ignores "Close" and × until it
     * has finished opening - about 170ms after the fade already looks finished.
     * So this waits for Bootstrap's own "finished opening" state: the same check
     * the site uses to decide whether to accept a close click.
     *
     * Note: this reads Bootstrap's internal state (_isShown, _isTransitioning).
     * If Demoblaze upgrades Bootstrap and these change, this fails with
     * "never finished opening" rather than passing silently.
     */
    public async openModal() {
        await this.openMenuIfCollapsed()
        await HomePage.aboutUsLink.waitForClickable()
        await HomePage.aboutUsLink.click()
        await this.closeButton.waitForClickable()
        await browser.waitUntil(
            async () => browser.execute(() => {
                const jQuery = (window as unknown as {
                    jQuery: (s: string) => { data(key: string): { _isShown?: boolean, _isTransitioning?: boolean } | undefined }
                }).jQuery
                const modal = jQuery('#videoModal').data('bs.modal')
                return modal?._isShown === true && modal._isTransitioning === false
            }),
            { timeoutMsg: 'The "About us" modal never finished opening' }
        )
    }

    /** Whether the video is paused, how far it has played, and whether the player shows an error. */
    public async getVideoState(): Promise<VideoState> {
        return browser.execute(() => {
            const video = document.querySelector('#example-video video') as HTMLVideoElement
            const player = document.getElementById('example-video')
            return {
                paused: video.paused,
                currentTime: video.currentTime,
                hasError: !!video.error || !!player?.classList.contains('vjs-error'),
            }
        })
    }

    /** Waits until the video has played for at least this many seconds. */
    public async waitForVideoToPlay(seconds: number) {
        let state: VideoState | undefined
        await browser.waitUntil(
            async () => {
                state = await this.getVideoState()
                return state.hasError || (!state.paused && state.currentTime >= seconds)
            },
            { timeout: 20000, timeoutMsg: '' }
        ).catch(() => {
            throw new Error(`The video never played ${seconds}s. Last state: ${JSON.stringify(state)}`)
        })
    }
}

export default new AboutUsPage()
