import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/site/json-ld";
import { LegalDoc } from "@/components/site/legal-doc";
import { seo } from "@/lib/pages";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = seo("/terms");

const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

export default function TermsPage() {
  return (
    <>
      <JsonLd path="/terms" />
      <LegalDoc
        title="Terms of Service"
        updated="27 December 2026"
        intro={
          <>
            <p>These terms cover the {SITE_NAME} website at quarryui.tech and the components, templates and files we publish there. By using the site you agree to them.</p>
            <p>The short version: the code is free to use, also for paid work. The site is provided as it is. Please be decent about it.</p>
          </>
        }
        sections={[
          {
            title: "Who these terms are with",
            body: (
              <>
                <p>{SITE_NAME} is made by Prodhosh, an independent developer in India. &ldquo;We&rdquo; means the maker of the site, and &ldquo;you&rdquo; means anyone who uses it. If you use the site for a company, you agree on its behalf.</p>
              </>
            ),
          },
          {
            title: "Using the site",
            body: (
              <>
                <p>You may browse the site, copy what you find and install it into your own projects, for personal or commercial work. Please do not:</p>
                <ul>
                  <li>try to break, overload or get into parts of the site that are not meant for you</li>
                  <li>get around the limits we set, such as the number of free prompt copies</li>
                  <li>collect information about other people who use the site</li>
                  <li>use the site for anything illegal, or pretend to be us or someone else</li>
                </ul>
                <p>Search engines and AI tools are welcome to read our public pages. If you find a security problem, please tell us privately first, the way our <a href="https://github.com/PRODHOSH/quarry-ui/security" target="_blank" rel="noreferrer">security page</a> describes.</p>
              </>
            ),
          },
          {
            title: "The code and its licence",
            body: (
              <>
                <p>The source code of {SITE_NAME} is released under the <a href="https://github.com/PRODHOSH/quarry-ui/blob/main/LICENSE" target="_blank" rel="noreferrer">MIT License</a>. You can use, change and share it, in private and commercial projects, without asking. Keep the licence notice when you share the source itself. If these terms and the licence disagree about the code, the licence wins.</p>
                <p>Some files come from other people and keep their own terms, including design briefs and illustrations. The repository&rsquo;s third party notices name them.</p>
                <p>The {SITE_NAME} name and logo are not part of the licence. Please do not use them in a way that suggests your product is ours.</p>
              </>
            ),
          },
          {
            title: "Demo brands and pictures",
            body: (
              <>
                <p>The businesses, people, prices and reviews in our templates are made up. Replace them with your own before you put a site online, and check that you may use any picture or font you keep.</p>
              </>
            ),
          },
          {
            title: "Brand names in design briefs",
            body: (
              <>
                <p>The design briefs describe the public look of well known brands, for reference and learning. Those names, logos and designs belong to their owners. They are not affiliated with {SITE_NAME} and do not endorse it, and a brief gives you no right to use a brand&rsquo;s trademarks. If you own a brand and want its brief changed or removed, write to {mail}.</p>
              </>
            ),
          },
          {
            title: "Accounts",
            body: (
              <>
                <p>An account is optional. You sign in with Google or GitHub, and their terms apply to that part. You are responsible for what happens on your account, so tell us if someone else has used it.</p>
                <p>You can stop using your account at any time and ask us to delete it. We may suspend an account that breaks these terms or puts the site at risk.</p>
              </>
            ),
          },
          {
            title: "Prompts and AI tools",
            body: (
              <>
                <p>Our prompts and briefs are written for AI tools made by other companies. What those tools produce is up to them, so read the result before you use it.</p>
              </>
            ),
          },
          {
            title: "What you send us",
            body: (
              <>
                <p>If you send us a message, a bug report or a pull request, it stays yours. You allow us to use it to run and improve the project. Contributions to the repository are licensed under the MIT License.</p>
              </>
            ),
          },
          {
            title: "Free now, paid later",
            body: (
              <>
                <p>Everything on the site today is free. Joining the Quarry Pro waiting list costs nothing and does not oblige you to buy. If we ever sell something, you will see its price and its own terms before you pay.</p>
              </>
            ),
          },
          {
            title: "Your privacy",
            body: (
              <>
                <p>Our <Link href="/privacy">Privacy Policy</Link> explains what we collect, including through Google Analytics and Microsoft Clarity, why we do it, and how to have it deleted.</p>
              </>
            ),
          },
          {
            title: "No warranty",
            body: (
              <>
                <p>The site and everything on it is provided &ldquo;as is&rdquo;, without promises of any kind. We work to make each piece accessible, secure and reliable, but we cannot promise that it fits your project or has no mistakes. Check anything important before you ship it.</p>
              </>
            ),
          },
          {
            title: "Limit of liability",
            body: (
              <>
                <p>As far as the law allows, we are not responsible for loss or damage that comes from using the site or the code, including lost data, lost profit or problems in your own product. Because the service is free, our total liability is limited to what you paid us for it. Nothing here removes rights or responsibilities that the law does not allow us to limit.</p>
              </>
            ),
          },
          {
            title: "Other services",
            body: (
              <>
                <p>The site links to and relies on services run by others. We do not control them and are not responsible for what they do.</p>
              </>
            ),
          },
          {
            title: "Changes",
            body: (
              <>
                <p>We may change, pause or remove parts of the site. We may also update these terms, and when we do we change the date at the top. If you keep using the site after that, you accept the new terms. Code you already installed keeps the licence it came with.</p>
              </>
            ),
          },
          {
            title: "Governing law",
            body: (
              <>
                <p>These terms follow the laws of India, and the courts there decide disputes, unless the consumer law where you live says otherwise. Please write to us first. Most things can be solved with one email. If one part of these terms turns out not to be valid, the rest still applies.</p>
              </>
            ),
          },
          {
            title: "Contact",
            body: (
              <>
                <p>Questions about these terms go to {mail}.</p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
