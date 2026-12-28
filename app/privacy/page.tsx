import type { Metadata } from "next";
import Link from "next/link";
import { AnalyticsSwitch } from "@/components/site/analytics-switch";
import { JsonLd } from "@/components/site/json-ld";
import { LegalDoc } from "@/components/site/legal-doc";
import { seo } from "@/lib/pages";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = seo("/privacy");

const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

/** Every cookie, by the name you would see in the browser. */
const COOKIES = [
  ["__Host-qs", "Keeps you signed in", "60 days"],
  ["qin", "Tells the page to ask who is signed in", "60 days"],
  ["__Host-qf", "Protects the few seconds of signing in", "10 minutes"],
  ["qpc", "Counts free prompt copies", "1 year"],
  ["_ga, _ga_*", "Google Analytics: tells visits apart", "Up to 2 years"],
  ["_clck, _clsk", "Microsoft Clarity: joins the pages of one visit", "Up to 1 year"],
  ["CLID, MUID, ANONCHK, MR, SM", "Microsoft: set on its own addresses by Clarity", "Set by Microsoft"],
];

const Cookies = () => (
  <div className="overflow-x-auto rounded-xl border">
    <table className="w-full min-w-[30rem] text-left text-sm">
      <thead className="text-foreground">
        <tr>{["Cookie", "What it does", "How long"].map((h) => <th key={h} scope="col" className="px-4 py-2.5 font-medium">{h}</th>)}</tr>
      </thead>
      <tbody>
        {COOKIES.map(([name, what, time]) => (
          <tr key={name} className="border-t align-top"><td className="px-4 py-2.5 font-mono text-[0.8125rem] text-foreground">{name}</td><td className="px-4 py-2.5">{what}</td><td className="px-4 py-2.5">{time}</td></tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default function PrivacyPage() {
  return (
    <>
      <JsonLd path="/privacy" />
      <LegalDoc
        title="Privacy Policy"
        updated="28 December 2026"
        intro={
          <>
            <p>{SITE_NAME} is a free, open source library of components and templates. This page says what information we collect, why, who handles it and how you can have it deleted.</p>
            <p>The short version: you can use everything without an account. If you sign in, we store your name, email address, picture and saved items, and use them only to run your account. We use Google Analytics and Microsoft Clarity to improve the site. We never sell your information or use it for ads.</p>
          </>
        }
        sections={[
          {
            title: "Who we are",
            body: (
              <>
                <p>{SITE_NAME} runs the website at quarryui.tech. It is made by Prodhosh, an independent developer in India, who decides how the data described here is used. You can reach us at {mail}.</p>
              </>
            ),
          },
          {
            title: "What we collect",
            body: (
              <>
                <p>It depends on what you do.</p>
                <ul>
                  <li><strong>Just looking around:</strong> no account and no name. We count visits with the analytics tools described below.</li>
                  <li><strong>Signing in with Google or GitHub:</strong> your name, email address, the link to your profile picture, and the account number that service uses for you. We keep an email address only if the service says it is verified.</li>
                  <li><strong>Saving an item without an account:</strong> the list stays in your browser and is not sent to us. If you sign in later, it moves to your account.</li>
                  <li><strong>Saving an item while signed in:</strong> which item you saved and when, linked to your account.</li>
                  <li><strong>Copying a prompt without signing in:</strong> how many you copied, in a cookie, and the same count next to a scrambled code made from your network address. We do not store the address itself in our database.</li>
                  <li><strong>Joining the waiting list:</strong> your email address and the date.</li>
                  <li><strong>Writing to us:</strong> your message and your address, so that we can answer.</li>
                </ul>
                <p>We never ask for payment details, phone numbers or home addresses.</p>
              </>
            ),
          },
          {
            title: "Google and GitHub sign in",
            body: (
              <>
                <p>When you choose Google, we ask for the three basic permissions: <code>openid</code>, <code>email</code> and <code>profile</code>. They give us your Google account number, name, email address and profile picture. We cannot see your password, and we have no access to your Gmail, Drive, contacts, calendar or anything else.</p>
                <p>When you choose GitHub, we read your public profile and your email addresses, and keep only the primary one. We cannot see or change your private repositories.</p>
                <p>We use this information to create your account, recognise you when you come back, show your name and picture in the menu, and join your Google and GitHub sign ins into one account when the email is the same. That is all. The access key we get from Google or GitHub is used once, during sign in, and is never stored.</p>
                <p>Our use of information received from Google follows the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">Google API Services User Data Policy</a>, including its Limited Use requirements. We do not sell it, use it for advertising, use it to judge credit, or use it to train AI models. No person reads it unless you ask us for help, or we have to for security or by law.</p>
              </>
            ),
          },
          {
            title: "What we use it for",
            body: (
              <>
                <ul>
                  <li>To run the site, keep you signed in and remember what you saved.</li>
                  <li>To limit free prompt copies and stop abuse.</li>
                  <li>To write to you about Quarry Pro, if you joined the waiting list.</li>
                  <li>To see which pages people use and where they get stuck, so that we can improve them.</li>
                  <li>To answer you when you write to us.</li>
                </ul>
                <p>We do nothing else with it. We do not sell or rent your information, we show no ads, and we do not build profiles of you or make automatic decisions about you.</p>
              </>
            ),
          },
          {
            title: "Analytics",
            body: (
              <>
                <p>We use two tools to understand how the site is used.</p>
                <ul>
                  <li><strong>Google Analytics</strong> tells us which pages are visited, roughly where visitors are, and what browser and kind of device they use. We switched off its advertising features. Here is <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noreferrer">how Google uses this information</a>.</li>
                  <li><strong>Microsoft Clarity</strong> shows us how people use a page, through heatmaps and session replays. It records clicks, scrolling, mouse movement and what the page looked like. What you type is hidden. This helps us find mistakes and improve the site. Microsoft collects this data too, as described in the <a href="https://www.microsoft.com/privacy/privacystatement" target="_blank" rel="noreferrer">Microsoft Privacy Statement</a>.</li>
                </ul>
                <p>In the European Economic Area, the United Kingdom and Switzerland, both are set to work without analytics cookies. If your browser sends the Global Privacy Control signal, neither is loaded at all. You can also turn both off here:</p>
                <AnalyticsSwitch />
                <p>We also use <strong>Google Search Console</strong>. It shows us which searches lead to our pages, as totals. It adds nothing to the site and does not tell us who searched.</p>
              </>
            ),
          },
          {
            title: "Cookies and browser storage",
            body: (
              <>
                <p>These are all the cookies the site uses.</p>
                <Cookies />
                <p>Your browser also remembers a few settings for us, such as light or dark and whether previews play. They stay on your device. You can delete cookies and stored settings in your browser at any time. The site keeps working, but you will be signed out.</p>
              </>
            ),
          },
          {
            title: "Who else handles data",
            body: (
              <>
                <p>We share data only with the services that run the site, and only as much as they need.</p>
                <ul>
                  <li><strong>Cloudflare</strong> delivers the site, runs our server code and stores the database. Like any host, it sees technical details of each request, such as your IP address.</li>
                  <li><strong>Google</strong> and <strong>GitHub</strong> handle sign in, if you choose them.</li>
                  <li><strong>Google Analytics</strong> and <strong>Microsoft Clarity</strong> measure use, as described above.</li>
                </ul>
                <p>Some demos load pictures or data from other sites, such as picsum.photos, Unsplash and GitHub. Your browser then contacts them directly, as it would on any website. Profile pictures load from Google or GitHub.</p>
                <p>Apart from this, we share information only if the law requires it. If the project ever moved to a new owner, we would tell you here before your data moved with it.</p>
              </>
            ),
          },
          {
            title: "Where data is stored",
            body: (
              <>
                <p>Our database is hosted by Cloudflare. Cloudflare, Google and Microsoft work in many countries, so your information may be processed outside the one you live in. They use agreements such as the standard contractual clauses to protect it when it moves.</p>
              </>
            ),
          },
          {
            title: "How long we keep it",
            body: (
              <>
                <ul>
                  <li><strong>Account and saved items:</strong> until you remove an item or ask us to delete your account.</li>
                  <li><strong>Sign in sessions:</strong> 60 days, or until you sign out.</li>
                  <li><strong>Waiting list:</strong> until Quarry Pro has opened and we have written to you, or until you ask us to remove you.</li>
                  <li><strong>Prompt counters:</strong> deleted 90 days after they were last used. The cookie lasts a year.</li>
                  <li><strong>Technical logs:</strong> a few days. When something breaks, the log keeps the error and the page it happened on, not who you are.</li>
                  <li><strong>Analytics:</strong> for the time set by Google and Microsoft in their own services.</li>
                </ul>
              </>
            ),
          },
          {
            title: "How we protect it",
            body: (
              <>
                <p>Everything travels over an encrypted connection, and the database is encrypted where it is stored. Session keys are kept only as a hash, so a copy of the database could not be used to sign in as you. Sign in cookies cannot be read by scripts, every change has to come from our own pages, and people can only reach their own saved items. Only the maker of the site can open the database.</p>
                <p>No system is perfectly safe. If something happens that puts your information at risk, we will tell you and the authorities as the law requires.</p>
              </>
            ),
          },
          {
            title: "Your rights and deleting your data",
            body: (
              <>
                <p>You can ask us to show, correct, export or delete your information, or to take you off the waiting list. Write to {mail} from the address on your account. We answer within 30 days, and deletion removes your account, sign ins, sessions and saved items for good.</p>
                <p>You can also cut the link yourself, in your <a href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer">Google account</a> or your <a href="https://github.com/settings/applications" target="_blank" rel="noreferrer">GitHub settings</a>. That stops the sign in, but does not delete what is stored here, so write to us for that.</p>
                <p>Laws such as the GDPR in Europe, India&rsquo;s Digital Personal Data Protection Act and the CCPA in California may give you more rights, including the right to object, to withdraw consent and to complain to your data protection authority. We respect them wherever you live. Where the law asks for a reason to use data, ours are: to provide what you asked for, our interest in a safe and useful site, and your consent where it is needed.</p>
              </>
            ),
          },
          {
            title: "Children",
            body: (
              <>
                <p>{SITE_NAME} is made for developers and designers and is not meant for children under 13. If you are under 18, please ask a parent or guardian before you make an account. If you think a child has given us information, write to us and we will delete it.</p>
              </>
            ),
          },
          {
            title: "Changes to this policy",
            body: (
              <>
                <p>When we change how we handle data, we update this page and the date at the top. If the change is a big one, we also say so on the site first. We will not use information you already gave us through Google in a new way without asking you.</p>
              </>
            ),
          },
          {
            title: "Contact",
            body: (
              <>
                <p>Questions, requests or complaints about privacy go to {mail}. A person reads every message. You can also read our <Link href="/terms">Terms of Service</Link>.</p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
