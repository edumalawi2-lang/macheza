import Link from "next/link";
import {
  ArrowRight,
  Globe2,
  Image,
  LockKeyhole,
  MessageCircle,
  Users
} from "lucide-react";

export default function Home() {
  return (
    <main className="home-page">
      <header className="home-nav">
        <Link className="home-brand" href="/">
          <span className="brand-mark"><MessageCircle size={22} /></span>
          MUDZI
        </Link>
        <nav aria-label="Landing navigation">
          <a href="#features">Features</a>
          <a href="#privacy">Privacy</a>
          <Link href="/login">Log in</Link>
        </nav>
        <Link className="home-nav-button" href="/register">
          Create account <ArrowRight size={17} />
        </Link>
      </header>

      <section className="home-hero">
        <div className="home-copy">
          <span className="eyebrow"><LockKeyhole size={15} /> Private by design</span>
          <h1>Talk freely.<br /><span>Stay close.</span></h1>
          <p>
            Simple, reliable, private chats for friends, family, and communities.
            Share messages, photos, stories, and moments from any device.
          </p>
          <div className="home-actions">
            <Link className="btn home-primary" href="/register">
              Get started <ArrowRight size={18} />
            </Link>
            <Link className="btn secondary" href="/login">Log in</Link>
          </div>
          <div className="home-proof">
            <span><strong>Free</strong> to use</span>
            <span><strong>Private</strong> conversations</span>
            <span><strong>24/7</strong> access</span>
          </div>
        </div>

        <div className="chat-visual" aria-label="MUDZI chat preview">
          <div className="visual-orb visual-orb-one" />
          <div className="visual-orb visual-orb-two" />
          <div className="phone-shell">
            <div className="phone-top">
              <span className="phone-avatar">M</span>
              <div>
                <strong>MUDZI Family</strong>
                <small>4 members · online</small>
              </div>
              <span className="phone-status" />
            </div>
            <div className="phone-chat">
              <div className="chat-date">Today</div>
              <div className="preview-bubble incoming">
                Hey! Are we still meeting later?
                <small>10:42</small>
              </div>
              <div className="preview-bubble outgoing">
                Yes! I will be there at 6.
                <small>10:43 ✓✓</small>
              </div>
              <div className="preview-bubble incoming photo-bubble">
                <div className="preview-photo">
                  <div className="photo-sun" />
                  <div className="photo-hill photo-hill-one" />
                  <div className="photo-hill photo-hill-two" />
                </div>
                This view is beautiful!
                <small>10:45</small>
              </div>
              <div className="preview-bubble outgoing">
                Save me a spot 😊
                <small>10:46 ✓✓</small>
              </div>
            </div>
            <div className="phone-composer">
              <span>Message</span>
              <button aria-label="Send message"><ArrowRight size={17} /></button>
            </div>
          </div>
        </div>
      </section>

      <section className="feature-strip" id="features">
        <article>
          <span><MessageCircle size={22} /></span>
          <div><h2>Simple chats</h2><p>Messages that feel fast, clear, and effortless.</p></div>
        </article>
        <article>
          <span><Users size={22} /></span>
          <div><h2>Groups & friends</h2><p>Keep every circle connected in one place.</p></div>
        </article>
        <article>
          <span><Image size={22} /></span>
          <div><h2>Share moments</h2><p>Photos, videos, status updates, and stories.</p></div>
        </article>
      </section>

      <section className="privacy-section" id="privacy">
        <div className="privacy-icon"><LockKeyhole size={34} /></div>
        <div>
          <span className="eyebrow">YOUR CONVERSATIONS, YOUR SPACE</span>
          <h2>Private conversations should stay private.</h2>
          <p>Control your profile, visibility, read receipts, and who can reach you.</p>
        </div>
        <Link className="btn secondary" href="/privacy">Explore privacy <ArrowRight size={17} /></Link>
      </section>

      <footer className="home-footer">
        <Link className="home-brand" href="/"><span className="brand-mark"><MessageCircle size={19} /></span>MUDZI</Link>
        <p><Globe2 size={15} /> Available on desktop and mobile</p>
        <div><Link href="/legal">Legal</Link><Link href="/support">Support</Link></div>
      </footer>
    </main>
  );
}
