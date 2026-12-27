import Script from "next/script";
import { ANALYTICS_OFF } from "@/lib/site";

const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "G-PGZKRBR77B";
const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID ?? "zzoo1ysf72";

/** Where cookies need a yes first. Nobody there is asked, so nobody there gets one: visits are counted without cookies. */
const ASK_FIRST = ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO", "GB", "CH"];

/**
 * Google Analytics and Microsoft Clarity. Both wait until the page is done, skip the demos that run inside a frame, never
 * use advertising features, and stay away from people who switched them off here or in their browser.
 *
 * Do not give the script the id "clarity". Browsers turn ids into globals, and Clarity needs that name for itself.
 */
export function Analytics() {
  if (!GA_ID && !CLARITY_ID) return null;
  return (
    <Script id="analytics" strategy="lazyOnload">{`(function(w,d){
var off=false;try{off=localStorage.getItem("${ANALYTICS_OFF}")==="1"}catch(e){}
if(w.top!==w||off||navigator.globalPrivacyControl)return;
function load(src){var s=d.createElement("script");s.async=true;s.src=src;d.head.appendChild(s)}
var ga="${GA_ID}",cl="${CLARITY_ID}";
if(ga){w.dataLayer=w.dataLayer||[];w.gtag=function(){w.dataLayer.push(arguments)};
gtag("consent","default",{ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"granted"});
gtag("consent","default",{ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"denied",region:${JSON.stringify(ASK_FIRST)}});
gtag("js",new Date());gtag("config",ga,{allow_google_signals:false,allow_ad_personalization_signals:false});
load("https://www.googletagmanager.com/gtag/js?id="+ga)}
if(cl){w.clarity=w.clarity||function(){(w.clarity.q=w.clarity.q||[]).push(arguments)};
var zone="";try{zone=Intl.DateTimeFormat().resolvedOptions().timeZone||""}catch(e){}
var ask=!zone||/^(Europe|Arctic)\\/|^Atlantic\\/(Azores|Canary|Faroe|Madeira|Reykjavik)|^Asia\\/(Nicosia|Famagusta)/.test(zone);
clarity("consentv2",{ad_Storage:"denied",analytics_Storage:ask?"denied":"granted"});
load("https://www.clarity.ms/tag/"+cl)}
})(window,document)`}</Script>
  );
}
