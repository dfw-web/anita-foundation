import type { CSSProperties } from "react";
import { SITE_NAME } from "@/lib/site";

/*
  Loading animation (styles: "Intro and page loader" in globals.css).
  - <IntroHeadScript> runs before first paint. Only on the first page load of a
    visit (sessionStorage) does it add .apf-on to <html>, which shows <Intro>.
    Without JavaScript the intro never shows, so content is never hidden.
  - <Intro> plays the full sequence and leaves once the page has loaded
    (at least ~1.6s). A tap or key press skips it.
  - <PageLoader> is the short version (logo + heartbeat) used by loading.tsx.
*/

const LOGO = "/images/apf-logo-intro.webp";
/** Heartbeat (ECG) line; the keyframes in globals.css follow these points. */
const ECG = "M0 28L64 28L74 22L84 28L98 28L104 33L112 6L120 42L126 28L142 28L156 19L170 28L240 28";

const HEAD = `try{var d=document.documentElement;if(!sessionStorage.getItem("apf-intro")){sessionStorage.setItem("apf-intro","1");d.classList.add("apf-on");if(matchMedia("(prefers-reduced-motion: reduce)").matches)d.classList.add("apf-rm");new Image().src="${LOGO}"}}catch(e){}`;

const RUN = `(function(){var d=document.documentElement,o=document.getElementById("apf-intro");if(!o||!d.classList.contains("apf-on"))return;
var rm=d.classList.contains("apf-rm"),t0=Date.now(),busy=0,lg=o.querySelector(".apf-logo");
function show(){setTimeout(function(){lg.classList.add("in")},Math.max(0,350-(Date.now()-t0)))}if(lg.complete&&lg.naturalWidth)show();else lg.onload=lg.onerror=show;
function end(){busy=2;d.classList.remove("apf-on","apf-rm");removeEventListener("keydown",skip,true)}
function skip(){if(!busy)end()}
o.addEventListener("click",skip);addEventListener("keydown",skip,true);
function up(){var m=document.getElementById("main");if(m&&m.animate)m.animate([{opacity:.35,transform:"translateY(10px)"},{opacity:1,transform:"none"}],{duration:500,easing:"ease-out"})}
function exit(){if(busy)return;busy=1;
if(rm){o.style.transition="opacity .2s";o.style.opacity="0";return setTimeout(end,200)}
var disc=o.querySelector(".apf-disc");if(!disc.animate)return end();
var r=o.querySelector(".apf-stage").getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,W=innerWidth,H=innerHeight,R=Math.ceil(Math.hypot(Math.max(x,W-x),Math.max(y,H-y)))+2,at=function(r,yy){return"circle("+r+"px at "+x+"px "+yy+"px)"};
disc.style.display="block";
disc.animate([{clipPath:at(r.width/2,y)},{clipPath:at(R,y)}],{duration:240,easing:"cubic-bezier(.55,0,.8,.2)",fill:"forwards"}).onfinish=function(){
var b=document.body,yy=y+scrollY;d.classList.add("apf-rv");end();up();
var a=b.animate([{clipPath:at(0,yy)},{clipPath:at(R,yy)}],{duration:300,easing:"cubic-bezier(.2,0,0,1)"});
a.onfinish=a.oncancel=function(){d.classList.remove("apf-rv")}}}
function ready(){setTimeout(exit,Math.max(0,(rm?0:1650)-(Date.now()-t0)))}
if(document.readyState==="complete")ready();else addEventListener("load",ready);
setTimeout(exit,8000)})()`;

export function IntroHeadScript() {
  return <script dangerouslySetInnerHTML={{ __html: HEAD }} />;
}

/** The heartbeat line: faint base, drawn line, travelling pulse and glowing tip. */
function Heartbeat({ draw }: { draw: boolean }) {
  return (
    <svg className="apf-ecg" viewBox="-8 -2 256 52" aria-hidden="true" focusable="false">
      {draw && <path className="apf-ecg-draw" d={ECG} />}
      {!draw && <path className="apf-ecg-base" d={ECG} />}
      <path className="apf-ecg-beat" d={ECG} />
      {draw && (
        <g className="apf-tip apf-tip-draw">
          <circle r="7" className="apf-glow" />
          <circle r="3" />
        </g>
      )}
      <g className="apf-tip apf-tip-beat">
        <circle r="7" className="apf-glow" />
        <circle r="3" />
      </g>
    </svg>
  );
}

export function Intro() {
  return (
    <>
      <div id="apf-intro" className="apf-intro">
        <div className="apf-box" role="status" aria-label="Loading">
          <div className="apf-stage" aria-hidden="true">
            <svg className="apf-ring" viewBox="0 0 152 152" focusable="false">
              <circle cx="76" cy="76" r="74" pathLength={100} />
            </svg>
            {/* eslint-disable-next-line @next/next/no-img-element -- must load before React; tiny file */}
            <img className="apf-logo" src={LOGO} alt="" width={120} height={120} />
          </div>
          <Heartbeat draw />
          <p className="apf-name" aria-hidden="true">
            {Array.from(SITE_NAME).map((ch, i) => (
              <span key={i} style={{ "--i": i } as CSSProperties}>
                {ch === " " ? " " : ch}
              </span>
            ))}
          </p>
        </div>
        <button type="button" className="apf-skip">
          Skip
        </button>
        <div className="apf-disc" aria-hidden="true" />
      </div>
      <script dangerouslySetInnerHTML={{ __html: RUN }} />
    </>
  );
}

/** Short loader for slow page changes: logo and heartbeat pulse only. */
export function PageLoader() {
  return (
    <div className="apf-loader" role="status" aria-label="Loading">
      <div aria-hidden="true" className="apf-loader-mark">
        <span className="apf-loader-logo">
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny file, no optimisation needed */}
          <img src={LOGO} alt="" width={64} height={64} />
        </span>
        <Heartbeat draw={false} />
      </div>
    </div>
  );
}
