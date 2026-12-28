function Box({ w, h, pill = false, hero = false, className = "", style }) {
  return (
    <span
      className={`skel${pill ? " skel-pill" : ""}${hero ? " skel-hero" : ""}${className ? " " + className : ""}`}
      style={{ width: w, height: h, ...style }}
    />
  );
}

function DishCardSkeleton({ admin = false }) {
  return (
    <div className="skel-dish-card">
      <div className="skel-dish-info">
        <Box w="120px" h="14px" />
        <span className="skel skel-dish-photo" />
        <Box w="68%" h="24px" />
        <Box w="92%" h="14px" />
        <Box w="60%" h="14px" />
      </div>
      <div className="skel-dish-side">
        <Box w="54px" h="20px" />
        {admin ? (
          <div className="skel-row">
            <Box w="62px" h="38px" pill />
            <Box w="58px" h="38px" pill />
          </div>
        ) : (
          <Box w="86px" h="42px" pill />
        )}
      </div>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className="skel-page" aria-hidden="true">
      <div className="phulkari-top-trim" />
      <div className="skel-nav-bar">
        <div className="skel-nav-inner">
          <div className="skel-stack">
            <Box w="110px" h="26px" />
            <Box w="140px" h="10px" />
          </div>
          <div className="skel-nav-links">
            <Box w="48px" h="14px" />
            <Box w="48px" h="14px" />
            <Box w="54px" h="14px" />
            <Box w="58px" h="14px" />
            <Box w="122px" h="42px" pill />
          </div>
        </div>
      </div>

      <div className="skel-hero-band">
        <div className="skel-hero-inner">
          <div className="skel-row">
            <Box w="170px" h="30px" pill hero />
            <Box w="190px" h="30px" pill hero />
          </div>
          <Box w="240px" h="12px" hero />
          <Box w="min(340px, 82%)" h="58px" hero />
          <Box w="min(420px, 90%)" h="26px" hero />
          <Box w="min(520px, 95%)" h="16px" hero />
          <Box w="min(420px, 78%)" h="16px" hero />
          <div className="skel-row" style={{ marginTop: 10 }}>
            <Box w="152px" h="48px" pill hero />
            <Box w="148px" h="48px" pill hero />
            <Box w="136px" h="48px" pill hero />
          </div>
        </div>
      </div>

      <div className="skel-banner" />

      <section className="container">
        <div className="skel-section-head">
          <Box w="120px" h="12px" />
          <Box w="min(280px, 72%)" h="36px" />
          <Box w="min(420px, 90%)" h="15px" />
        </div>
        <div className="signature-grid">
          {[0, 1, 2, 3].map((i) => (
            <div className="skel-sig-card" key={i}>
              <span className="skel skel-sig-media" />
              <div className="skel-sig-body">
                <Box w="72%" h="20px" />
                <Box w="95%" h="13px" />
                <Box w="70%" h="13px" />
                <div
                  className="skel-row"
                  style={{ justifyContent: "space-between", marginTop: 8 }}
                >
                  <Box w="56px" h="18px" />
                  <Box w="74px" h="12px" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function GuestSkeleton() {
  return (
    <div className="skel-page" aria-hidden="true">
      <div className="phulkari-top-trim" />
      <header className="app-header">
        <div className="app-header-inner">
          <Box w="118px" h="28px" />
          <Box w="82px" h="30px" pill style={{ marginLeft: "auto" }} />
        </div>
      </header>
      <div className="app-content">
        <div className="skel-strip">
          <Box w="142px" h="42px" pill />
          <Box w="116px" h="42px" pill />
        </div>
        <section>
          <Box w="128px" h="12px" />
          <div className="skel-spacer-sm" />
          <Box w="200px" h="36px" />
          <div className="skel-spacer-md" />
          <div className="skel-row">
            <Box w="64px" h="40px" pill />
            <Box w="108px" h="40px" pill />
            <Box w="84px" h="40px" pill />
            <Box w="78px" h="40px" pill />
          </div>
          <div className="skel-spacer-sm" />
          <div className="skel-row">
            <Box w="96px" h="36px" pill />
            <Box w="74px" h="36px" pill />
            <Box w="98px" h="36px" pill />
          </div>
          <div className="skel-spacer-md" />
          <div className="dishes">
            {[0, 1, 2, 3].map((i) => (
              <DishCardSkeleton key={i} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function ReceptionSkeleton() {
  return (
    <div className="skel-page" aria-hidden="true">
      <div className="phulkari-top-trim" />
      <header className="app-header">
        <div className="app-header-inner">
          <Box w="118px" h="28px" />
          <span style={{ marginLeft: "auto" }} className="skel-row">
            <Box w="92px" h="30px" pill />
            <Box w="88px" h="40px" pill />
          </span>
        </div>
      </header>
      <div className="app-content">
        <section>
          <div className="skel-row">
            <Box w="84px" h="40px" pill />
            <Box w="88px" h="40px" pill />
            <Box w="92px" h="40px" pill />
            <Box w="98px" h="40px" pill />
          </div>
          <div className="skel-spacer-md" />
          <Box w="160px" h="36px" />
          <div className="skel-spacer-sm" />
          <Box w="min(320px, 85%)" h="15px" />
          <div className="skel-spacer-md" />
          <div className="floor-map">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div className="skel-floor-tile" key={i}>
                <Box w="68px" h="11px" />
                <Box w="92px" h="24px" />
                <Box w="104px" h="13px" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function AdminSkeleton() {
  return (
    <div className="skel-page" aria-hidden="true">
      <div className="phulkari-top-trim" />
      <header className="app-header">
        <div className="app-header-inner">
          <Box w="118px" h="28px" />
          <span style={{ marginLeft: "auto" }} className="skel-row">
            <Box w="142px" h="30px" pill />
            <Box w="88px" h="40px" pill />
          </span>
        </div>
      </header>
      <div className="app-content">
        <section>
          <Box w="220px" h="12px" />
          <div className="skel-tables-bar">
            <div className="skel-stack" style={{ flex: "1 1 220px" }}>
              <Box w="132px" h="24px" />
              <Box w="min(340px, 90%)" h="14px" />
            </div>
            <div className="skel-row">
              <Box w="118px" h="42px" pill />
              <Box w="124px" h="42px" pill />
              <Box w="98px" h="42px" pill />
            </div>
          </div>
          <div className="between">
            <Box w="130px" h="36px" />
            <Box w="110px" h="42px" pill />
          </div>
          <div className="skel-spacer-md" />
          <div className="dishes">
            {[0, 1, 2, 3].map((i) => (
              <DishCardSkeleton key={i} admin />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export function LoadingScreen({ variant = "home", label = "Loading…" }) {
  const view =
    variant === "guest" ? (
      <GuestSkeleton />
    ) : variant === "reception" ? (
      <ReceptionSkeleton />
    ) : variant === "admin" ? (
      <AdminSkeleton />
    ) : (
      <HomeSkeleton />
    );

  return (
    <div role="status" aria-busy="true" aria-live="polite">
      {view}
      <span className="sr-only">{label}</span>
    </div>
  );
}
