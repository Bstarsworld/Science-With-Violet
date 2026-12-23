// The grown-up pages for online play: a plain-language safety guide, the privacy policy and the terms.
import React from 'react';
import { Link } from '../router';
import { OPERATOR, EFFECTIVE, RETAIN } from '../data/legal';
import { PHRASES } from '../../server/src/shared';
import { openOnline } from '../components/Online';

const Page: React.FC<{ kicker: string; title: string; children: React.ReactNode }> = ({ kicker, title, children }) => (
  <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-28 sm:pt-32 pb-16 text-white legal">
    <div className="kicker">{kicker}</div>
    <h1 className="h-pop mt-3 text-4xl sm:text-6xl">{title}</h1>
    <div className="mt-8 space-y-5 text-[17px] leading-relaxed text-white/85">{children}</div>
  </article>
);
const H: React.FC<{ id?: string; children: React.ReactNode }> = ({ id, children }) => <h2 id={id} className="font-display text-2xl sm:text-3xl text-white pt-6 scroll-mt-24">{children}</h2>;
const Box: React.FC<{ children: React.ReactNode; tone?: string }> = ({ children, tone = 'bg-white/10' }) => <div className={`rounded-3xl ${tone} p-5 sm:p-6`}>{children}</div>;
const Contact: React.FC = () => (
  <p>
    {OPERATOR.legalName}<br />
    {OPERATOR.address ? <>{OPERATOR.address}<br /></> : <>{OPERATOR.city}<br /></>}
    {OPERATOR.phone && <>{OPERATOR.phone}<br /></>}
    <a className="underline" href={`mailto:${OPERATOR.email}?subject=Science%20with%20Violet%20privacy`}>{OPERATOR.email}</a>
  </p>
);

// ---------------------------------------------------------------- online safety guide
export const OnlineSafetyPage: React.FC = () => (
  <Page kicker="For parents & guardians" title="Online play, explained">
    <p className="text-xl">Science with Violet works fully <b>offline</b> by default: no account needed, no chat, nothing sent anywhere. <b>Planet Violet Online</b> is an extra you can turn on, so your child can play Space Explorers with friends, visit their labs and race rockets.</p>
    <Box tone="bg-mint/15">
      <div className="font-display text-xl text-white">How we keep it safe</div>
      <ul className="mt-3 space-y-2 list-disc pl-5">
        <li><b>No typing to other kids.</b> Kids talk only with {PHRASES.length} preset phrases like “{PHRASES[0].t}” and “{PHRASES[4].t}”, and emotes like waving and dancing.</li>
        <li><b>No personal information.</b> We never ask for names, emails, birthdays, photos or locations. Nicknames are built from our word lists, like “Cosmic Otter 42”, and the name your child types in the scientist maker stays on your device.</li>
        <li><b>Friends need a friend code</b>, an 8-character code kids swap in real life. You can require a grown-up to approve every new friend.</li>
        <li><b>Friends-only mode</b> keeps your child in private worlds where only their friends can join.</li>
        <li><b>Report and block</b> on every player. A real adult reads reports, and players reported by several kids are muted automatically until we check.</li>
        <li><b>Daily time limits</b> you choose: 30 minutes, 1 hour, 2 hours or none.</li>
        <li><b>No ads, no purchases with real money</b>, and we never sell or share data.</li>
      </ul>
    </Box>
    <H>Turning it on</H>
    <ol className="list-decimal pl-5 space-y-2">
      <li>In Space Explorers (or the Rocket Race), tap <b>🌍 Play online</b>, then <b>I’m a grown-up</b>.</li>
      <li>Answer the grown-up question, read the summary and tick the four boxes.</li>
      <li>Pick your settings: who your child can play with, friend approval, races and the daily time limit.</li>
      <li>Your child picks a nickname from our word lists. That’s it!</li>
    </ol>
    <p>Online play is set up on each device separately. To change settings later, tap <b>🌍</b> → <b>Grown-ups</b>.</p>
    <button className="btn btn-sun" onClick={() => openOnline('grownups')}>👨‍👩‍👧 Open the grown-up controls</button>
    <H>What your child can see and do</H>
    <ul className="list-disc pl-5 space-y-2">
      <li><b>Space Explorers:</b> other kids’ scientists walking around with their nicknames, plus their preset phrases and emotes. Worlds hold up to 24 kids.</li>
      <li><b>Friends’ labs:</b> visit labs that friends chose to share, and walk around them together.</li>
      <li><b>Online rocket races:</b> race up to 5 other kids. Everyone flies the rocket they built in the Rocket Garage with Science Coins from experiments and games.</li>
    </ul>
    <H>Talking with your child</H>
    <ul className="list-disc pl-5 space-y-2">
      <li>Only add friends you know in real life.</li>
      <li>If anyone makes you feel bad or follows you around, tap <b>🚩 Report</b> and tell a grown-up.</li>
      <li>Be kind, play fair, and say “Good game!”</li>
    </ul>
    <H>Your controls</H>
    <ul className="list-disc pl-5 space-y-2">
      <li><b>Download</b> everything our server keeps about your child’s online scientist.</li>
      <li><b>Pause</b> online play on the device at any time.</li>
      <li><b>Delete all online data</b>: removes the online scientist, friends and shared lab from our server right away. Offline game progress stays on your device.</li>
    </ul>
    <H>Questions</H>
    <p><b>Can strangers message my child?</b> No. There is no messaging. Other kids can only show preset phrases and emotes, and only while in the same world.</p>
    <p><b>Can other kids find my child?</b> Not by name. In shared worlds kids see nicknames only. In friends-only mode nobody but friends can join your child.</p>
    <p><b>Does it cost anything?</b> No. Science Coins are earned by playing and doing science, never bought.</p>
    <p>Read the full <Link to="/privacy/" className="underline">privacy policy</Link> and <Link to="/terms/" className="underline">terms & community rules</Link>, or write to <a className="underline" href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>.</p>
  </Page>
);

// ---------------------------------------------------------------- privacy policy
export const PrivacyPage: React.FC = () => (
  <Page kicker={`Effective ${EFFECTIVE}`} title="Privacy policy">
    <p>Science with Violet is made for kids. This policy explains what information we collect, why, and the choices parents and guardians have. It covers the website at sciencewithviolet.com, our optional family accounts, and Planet Violet Online, our optional multiplayer mode.</p>
    <Box tone="bg-mint/15">
      <div className="font-display text-xl text-white">The short version</div>
      <ul className="mt-2 list-disc pl-5 space-y-1">
        <li>Without a family account or online play, all game progress stays on your device. We don’t receive it.</li>
        <li>A family account is optional. A parent signs in, never a child, and we save only game progress under made-up nicknames.</li>
        <li>Online play is off until a parent or guardian turns it on.</li>
        <li>Online play never asks for names, emails, photos, locations or birthdays, and kids can’t type messages to each other.</li>
        <li>No ads, no tracking, and we never sell or share personal information.</li>
        <li>Parents can see, download and delete their child’s saved and online data at any time.</li>
      </ul>
    </Box>

    <H>Who we are</H>
    <p>{OPERATOR.site} is produced and operated by:</p>
    <Contact />

    <H id="offline">Playing without an account or online play</H>
    <p>Everything your child makes and earns (their scientist, Science Coins, labs, rockets, photos and the name they type for their scientist) is saved only in your browser’s storage on your device. It is never sent to us. Clearing your browser’s site data deletes it. The website has no ads, no analytics and no social media trackers. Our fonts come from our own website. On pages with videos, your browser loads video pictures from YouTube, and our videos play from YouTube in its privacy-enhanced mode. Like any website, those services receive your device’s IP address, and YouTube’s own privacy policy applies when a video plays.</p>

    <H id="family">Family accounts: what we collect</H>
    <p>A family account is optional. It lets a child’s game follow them to another device. Only a parent or guardian may create one, by signing in with their own Google account and giving permission. Children don’t sign in, and we never ask for a child’s name, age, email or photo.</p>
    <p><b>About the parent.</b> When you sign in with Google, Google sends us your email address, your name, a link to your Google profile picture and a Google account number. We use them only to sign you in and to answer you if you write to us about your account. We also keep the date you gave permission, which version of this policy you agreed to, and when your family last played. Our sign-in system keeps the internet address and browser type of each sign-in to protect your account. We never see your Google password.</p>
    <p><b>About each child’s player.</b></p>
    <ul className="list-disc pl-5 space-y-1.5">
      <li><b>A random player number, a nickname</b> built from our word lists (like “Cosmic Otter”) <b>and a picture</b> picked from our list.</li>
      <li><b>Game progress</b>: Science Coins, badges, missions, discoveries, scores, labs, robots, rides, pets, coloring pages, and the colors and styles of their scientist.</li>
    </ul>
    <p><b>What stays on your device.</b> The name typed for a scientist, photos taken in the game, and everything about online play are never uploaded to the family account. Family accounts and online play are kept in separate systems, and we don’t connect them.</p>
    <p>If you sign in but don’t give permission, we delete your sign-in within about a week.</p>

    <H id="online">Planet Violet Online: what we collect</H>
    <p>Only if a parent or guardian turns online play on, our game server keeps:</p>
    <ul className="list-disc pl-5 space-y-1.5">
      <li><b>A random player number and a device key.</b> The key is saved on your device so your child can come back. We store only a scrambled (hashed) copy of it.</li>
      <li><b>A nickname</b> built from our word lists plus a number (like “Cosmic Otter 42”). Kids can’t type a nickname.</li>
      <li><b>A friend code</b>, used to add friends.</li>
      <li><b>The scientist’s look</b>: the colors and styles chosen in the scientist maker. Not the name typed there; that never leaves your device.</li>
      <li><b>The rocket</b>: parts, paint and race number, shown in races.</li>
      <li><b>One shared lab layout</b>, only if your child chooses to share a lab with friends.</li>
      <li><b>Friends, friend requests and blocks.</b></li>
      <li><b>Your settings</b>, which version of this policy was accepted, and when the player first and last played.</li>
      <li><b>Reports</b>: who reported whom, the reason picked from our list, and a short list of the reported player’s recent in-game actions (like “said: Hi!”). While a child is online, the server keeps their last 30 actions in memory only. They are saved only if another player reports them.</li>
      <li><b>Daily totals</b>, like how many players were online. These are counts, not information about any child.</li>
    </ul>
    <p>While your child plays, the server also passes along live game information: where their scientist is standing, which preset phrase or emote they used, and race positions and times. This is shared with the other players in the same world and is not stored.</p>
    <p><b>Internet (IP) addresses.</b> Every connection on the internet uses one. Our server uses it only in memory, to limit how many connections can come from one place, and never stores or logs it. Our network provider, Cloudflare, handles it to deliver the connection.</p>
    <p><b>Online play does not collect</b> names, email addresses, phone numbers, home or school addresses, photos, video, voice recordings, precise location, birthdays, contacts or any typed messages.</p>

    <H>How we use it</H>
    <p>We use family accounts only to save each child’s game and load it on your family’s devices. We use online play information only to run online play and keep it safe: showing your child’s scientist to other players in the same world, friends, shared labs and races, moderation, rate limits and blocking, and fixing problems. We never use it for advertising, building profiles or contacting your child.</p>
    <p>Under the U.S. Children’s Online Privacy Protection Act (COPPA), the random player number and device key are persistent identifiers. We rely on COPPA’s “support for the internal operations” exception for them: we use them only to keep your child signed in to their online scientist, deliver game data between players, keep the service secure, and fix problems. We make sure they are used for nothing else: our server contains only game code, there is no advertising or analytics code in online play, and only the adults who run Science with Violet can access the server. Because online play collects no other personal information, we don’t ask for your name or email. A parent or guardian still has to turn online play on and agree to this policy.</p>

    <H>Who can see what</H>
    <ul className="list-disc pl-5 space-y-1.5">
      <li><b>Other players in the same world</b> see your child’s nickname, scientist, rocket, movements, preset phrases and emotes.</li>
      <li><b>Friends</b> also see whether your child is online and where (Space Explorers, a lab or a race), and the lab your child shared.</li>
      <li><b>Nobody</b> sees your child’s friend code unless your child or you give it to them.</li>
      <li><b>Our moderators</b> (the adults who run Science with Violet) see reports and the online player list.</li>
    </ul>

    <H>Sharing</H>
    <p>We do not sell, rent or share children’s personal information, and we don’t let third parties collect it through our site. We use a few service providers, only to deliver the site and the game: <b>GitHub Pages</b> hosts the website files, <b>Cloudflare</b> carries connections to our game server (which runs on our own computer), and <b>Google</b>, through YouTube, serves our videos. Each handles visitors’ IP addresses to deliver what you asked for. None of them receive anything from online play. If you create a family account, <b>Google</b> handles your sign-in and <b>Supabase</b> stores the account and saved games for us in the United States. Supabase may use them only to provide that service. We may share information only if the law requires it or to protect a child’s safety.</p>

    <H id="retention">How long we keep it</H>
    <ul className="list-disc pl-5 space-y-1.5">
      <li>An online scientist with no online play for <b>{RETAIN.inactiveMonths} months</b> is deleted automatically, with its friends and shared lab.</li>
      <li>Reports are deleted after <b>{RETAIN.reportDays} days</b>, and unanswered friend requests after <b>{RETAIN.requestDays} days</b>.</li>
      <li>We keep nightly backups for <b>{RETAIN.backupDays} days</b>. Deleted data leaves the backups within {RETAIN.backupDays} days.</li>
      <li>A family account that hasn’t been used for <b>{RETAIN.inactiveMonths} months</b> is deleted automatically, with every player and saved game in it.</li>
      <li>Online play never stores IP addresses.</li>
    </ul>

    <H id="choices">Parents’ choices and rights</H>
    <p>On your child’s device, tap <b>🌍</b> → <b>Grown-ups</b> to:</p>
    <ul className="list-disc pl-5 space-y-1.5">
      <li><b>Review</b>: download everything our server holds about your child’s online scientist.</li>
      <li><b>Change</b> settings, the nickname and the daily time limit.</li>
      <li><b>Stop</b>: pause online play at any time. We won’t collect anything while it’s off.</li>
      <li><b>Delete</b>: remove all online data from our server right away.</li>
    </ul>
    <p>For a family account, tap the player button at the top of any page (💾 or your child’s picture) → <b>Grown-ups</b> to download everything, delete one child’s player, or delete the whole account right away. You can also take back your permission by deleting the account. Progress on your own device isn’t affected unless we tell you so first.</p>
    <p>You can also email us. For a family account, write from the email address you sign in with. For online play, because we don’t collect names or emails, please include the friend code shown in the Grown-ups screen so we can find the right scientist. We never require a child to share more information than the game needs.</p>

    <H>Keeping it secure</H>
    <p>We follow a written information security program, reviewed at least once a year. Connections are encrypted. The game server isn’t open to the internet except through an encrypted Cloudflare tunnel, and its controls are reachable only on our private network with a long password. Device keys are stored hashed, we keep as little as possible, everything a browser sends is checked before it’s stored, and backups are kept private. One named adult is responsible for the program.</p>

    <H>Changes to this policy</H>
    <p>If we change what family accounts or online play collect or how we use it, we’ll update this page and ask a parent or guardian to agree again before it continues.</p>

    <H>Contact us</H>
    <Contact />
  </Page>
);

// ---------------------------------------------------------------- terms + community rules
export const TermsPage: React.FC = () => (
  <Page kicker={`Effective ${EFFECTIVE}`} title="Terms & community rules">
    <Box tone="bg-sun/15">
      <div className="font-display text-2xl text-white">🪐 Planet Violet rules for scientists</div>
      <ol className="mt-3 list-decimal pl-5 space-y-1.5 text-lg">
        <li><b>Be kind.</b> Use phrases and emotes to cheer people on.</li>
        <li><b>Only add friends you know in real life.</b></li>
        <li><b>Keep secrets secret.</b> Never tell anyone your real name, school, address or passwords, even if they ask.</li>
        <li><b>Play fair</b> in races. No cheating!</li>
        <li><b>If something feels wrong</b>, tap 🚩 Report and tell a grown-up right away.</li>
        <li><b>Have fun and do science!</b></li>
      </ol>
    </Box>
    <H>For parents and guardians</H>
    <p>These terms apply to sciencewithviolet.com and Planet Violet Online, run by {OPERATOR.name}. By creating a family account or turning on online play, you agree to them for yourself and your child, along with our <Link to="/privacy/" className="underline">privacy policy</Link>.</p>
    <p><b>Free, with no purchases.</b> Science with Violet is free. Science Coins, rocket parts and lab items are earned by playing and can’t be bought, sold or traded for anything outside the game. They have no real-world value.</p>
    <p><b>Permission.</b> Family accounts and online play may only be set up by a parent or legal guardian who is 18 or older.</p>
    <p><b>Behavior.</b> Players must follow the rules above. To keep everyone safe, we may mute a player, send them back to the menu, or pause their online play, with or without notice. Players reported by several kids are muted automatically until an adult checks.</p>
    <p><b>What kids make.</b> Labs and rockets your child builds stay theirs. By sharing a lab with friends, you let us show it to those friends inside the game.</p>
    <p><b>The service.</b> Online play runs on our own small server and may sometimes be offline for maintenance. We may change, pause or end online play at any time. The site and game are provided “as is”, without warranties, and to the extent the law allows, {OPERATOR.name} isn’t liable for indirect or incidental damages from using them.</p>
    <p><b>Our stuff.</b> Science with Violet, Violet’s show, characters, art and game are owned by {OPERATOR.name}. Please don’t copy them except for personal, non-commercial use, like printing a coloring page.</p>
    <p><b>Changes.</b> We may update these terms. If we make an important change to online play, we’ll ask a parent or guardian to agree again.</p>
    <p><b>Law.</b> These terms are governed by the laws of the State of California, USA.</p>
    <p>Questions? Write to <a className="underline" href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>.</p>
  </Page>
);
