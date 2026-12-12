import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import Logo from '../components/Logo.jsx'
import { LEGAL_UPDATED, MIN_AGE, OPERATOR_NAME, SUPPORT_EMAIL } from '../config.js'

function Page({ title, children }) {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-blue-50 bg-white"><div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3"><Link to="/" aria-label="SkillSwap home"><Logo /></Link>
        <Link to="/" className="flex items-center gap-1 text-sm text-muted hover:text-royal"><ArrowLeft size={16} />Back</Link></div></header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <article className="card space-y-4 p-6 text-sm leading-relaxed sm:p-8">
          <h1 className="text-2xl font-extrabold">{title}</h1>
          <p className="text-xs text-muted">Last updated: {LEGAL_UPDATED}</p>
          {children}
          <p className="border-t pt-4 text-xs text-muted"><Link className="font-semibold text-royal" to="/terms">Terms</Link> · <Link className="font-semibold text-royal" to="/privacy">Privacy Policy</Link> · <Link className="font-semibold text-royal" to="/contact">Contact</Link></p>
        </article>
      </main>
    </div>
  )
}
const H = ({ children }) => <h2 className="pt-2 text-base font-bold">{children}</h2>
const Contact = () => (SUPPORT_EMAIL ? <a className="font-semibold text-royal" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> : <span>the Report option inside the app (on any profile or chat)</span>)

export function Terms() {
  return (
    <Page title="Terms of Use">
      <p>SkillSwap is a free platform where college students teach each other skills. It is run by {OPERATOR_NAME} ("we", "us"). By creating an account you agree to these terms.</p>
      <H>1. Who can use SkillSwap</H>
      <p>You must be at least {MIN_AGE} years old and a student or recent learner. Give true information in your profile. One person, one account.</p>
      <H>2. Be respectful and honest</H>
      <p>Do not harass, threaten, impersonate or spam anyone. Do not post illegal, hateful, sexual or misleading content. Do not use SkillSwap to sell things, recruit, or collect other people's personal data. Skill exchanges are free: do not ask for money.</p>
      <H>3. Meeting people, online and in person</H>
      <p>SkillSwap connects you with other students but we do not check who they are. You are responsible for your own safety. For in-person sessions choose a public place, tell a friend where you are going, and leave if you feel uncomfortable. Use Report or Block at any time. In an emergency contact local emergency services first.</p>
      <H>4. Your content</H>
      <p>You keep ownership of what you post. You allow us to show it to other signed-in students as part of the service. You promise you have the right to share it.</p>
      <H>5. Reports, blocking and removal</H>
      <p>We may remove content or suspend accounts that break these terms or put others at risk. You can block anyone and can delete your own account at any time in Settings.</p>
      <H>6. No guarantees</H>
      <p>SkillSwap is provided "as is". We do not guarantee the quality of any lesson, that a partner will show up, or that the service will always be available. We are not responsible for what other users say or do, to the extent the law allows.</p>
      <H>7. Changes and contact</H>
      <p>We may update these terms and will show the new date above. Questions or complaints: <Contact />.</p>
    </Page>
  )
}

export function Privacy() {
  return (
    <Page title="Privacy Policy">
      <p>This explains what SkillSwap collects, why, who can see it, and how you can remove it. {OPERATOR_NAME} runs SkillSwap.</p>
      <H>What we collect</H>
      <ul className="list-disc space-y-1 pl-5">
        <li><b>Account:</b> your email address or phone number, or your Google account name and email if you sign in with Google. Passwords are stored only as secure hashes by our login provider.</li>
        <li><b>Profile:</b> name, photo, college, department, year, bio, skills you teach and want to learn, availability and learning preferences.</li>
        <li><b>Activity:</b> exchange requests, chat messages, sessions you schedule (including time, time zone, place or Meet link), ratings and reviews, community posts, comments and likes, learning progress, notifications, blocks and reports.</li>
        <li><b>On your device:</b> a login token and your recently viewed profiles are kept in your browser's storage.</li>
      </ul>
      <H>Who can see what</H>
      <ul className="list-disc space-y-1 pl-5">
        <li><b>Every signed-in student</b> can view the profile fields above and your average rating, and your community posts. In Settings &gt; Privacy and safety you can hide yourself from Explore and Matches; people you have a request with can still see your profile.</li>
        <li><b>Only you and your partner</b> see your chat messages, your sessions together and the Meet link. Messages are not end-to-end encrypted: the people who run the service can technically access the database.</li>
        <li><b>Only you</b> see your notifications, learning progress and the people you blocked. Reports are visible to you and to the SkillSwap team.</li>
        <li>A person you block cannot see your profile or contact you, and is not told that you blocked them.</li>
      </ul>
      <H>Why we use it</H>
      <p>To run the service: sign you in, show you matches, connect you with partners, schedule sessions, send in-app notifications, keep the platform safe and fix problems. We do not sell your data and we do not show ads.</p>
      <H>Services we rely on</H>
      <p>Supabase hosts our database, login and file storage. If you use Google sign-in or create a Google Meet link, Google handles that step: for Meet links we only ask permission to create meeting rooms, we do not read your calendar, email or contacts. Where your data is stored depends on the region chosen for the project.</p>
      <H>How long we keep it</H>
      <p>Until you delete your account. Deleting your account (Settings &gt; Account) permanently removes your login, profile, photo, requests, messages, sessions, posts, ratings, notifications and progress. Ratings you gave and received are removed with it. Backups may keep copies for a short period.</p>
      <H>Your choices</H>
      <p>You can edit your profile, switch notification types on or off, hide yourself from discovery, block or report people, and delete your account at any time. To ask for a copy of your data or raise a concern, contact <Contact />.</p>
      <H>Children</H>
      <p>SkillSwap is for people aged {MIN_AGE} and over. If you believe a younger person is using it, please report it.</p>
      <H>Changes</H>
      <p>If this policy changes we will update the date above.</p>
    </Page>
  )
}

export function ContactPage() {
  return (
    <Page title="Contact">
      <p>Need help, want to report a problem, or have a question about your data?</p>
      <ul className="list-disc space-y-1 pl-5">
        <li>To report a person: open their profile or chat and choose <b>Report or block</b>. The SkillSwap team reviews reports.</li>
        <li>Account and privacy questions: {SUPPORT_EMAIL ? <>email <Contact />.</> : <>use the Help and support section in Settings.</>}</li>
        <li>Delete your account yourself: Settings &gt; Account.</li>
      </ul>
      <p className="text-muted">In an emergency, contact your local emergency services.</p>
    </Page>
  )
}
