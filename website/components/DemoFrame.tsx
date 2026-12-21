import type { DashboardDemo } from '../lib/site';

/** A browser window holding one dashboard demo: the video if there is one, otherwise its poster and a link to watch it. */
export default function DemoFrame({ demo }: { demo: DashboardDemo }) {
  return (
    <figure className="demo-frame">
      <div className="demo-bar" aria-hidden="true">
        <span className="demo-dots">
          <i />
          <i />
          <i />
        </span>
        <span className="demo-address">
          Rotara dashboard <b>{demo.page}</b>
        </span>
      </div>
      <div className={`demo-screen${demo.video ? " has-video" : ""}`}>
        {demo.video ? (
          <video src={demo.video} poster={demo.poster} autoPlay muted loop playsInline aria-label={demo.alt} />
        ) : (
          <>
            <img src={demo.poster} alt={demo.alt} loading="lazy" />
            <a className="demo-play" href={demo.href}>
              <span className="demo-play-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z" />
                </svg>
              </span>
              Watch the demo
            </a>
          </>
        )}
      </div>
    </figure>
  );
}
