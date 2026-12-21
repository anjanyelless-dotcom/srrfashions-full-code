import { useState, useEffect, useRef } from "react";
import { storePhone } from "../catalog";
import { whatsapp } from "../shop";
import { useStore } from "../store";
import { Brand, CollectionLinks, Icon } from "./Common";

function NavIcon({ name, label, action, count = 0, className = "" }) {
  const { open } = useStore();
  return (
    <button
      className={"icon " + className}
      onClick={() => open(action)}
      aria-label={label + (count ? ", " + count : "")}
    >
      <Icon name={name} />
      {count > 0 && (
        <span key={count} className="dot">
          {count}
        </span>
      )}
    </button>
  );
}
export function Header() {
  const { open, shop, play, saved, bag, filter, panel } = useStore();
  const [expanded, expand] = useState(false);
  const header = useRef(null),
    trigger = useRef(null),
    drop = useRef(null);
  useEffect(() => {
    const el = header.current;
    function update() {
      el.classList.toggle("raised", window.scrollY > 32);
      const max = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      el.style.setProperty(
        "--progress",
        Math.min(1, Math.max(0, window.scrollY / max)),
      );
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    observer?.observe(document.body);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      observer?.disconnect();
    };
  }, []);
  useEffect(() => {
    expand(false);
  }, [filter, panel]);
  useEffect(() => {
    if (!expanded) return;
    function dismiss(e) {
      if (
        !trigger.current.contains(e.target) &&
        !drop.current.contains(e.target)
      )
        expand(false);
    }
    function escape(e) {
      if (e.key === "Escape") {
        expand(false);
        trigger.current.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [expanded]);
  return (
    <header className="mast" ref={header}>
      <nav className="mainnav" aria-label="Main">
        <button onClick={() => shop("new")}>New Arrivals</button>
        <button
          id="collectionsBtn"
          ref={trigger}
          onClick={() => expand(!expanded)}
          aria-controls="drop"
          aria-expanded={expanded}
          onKeyDown={(e) => {
            if (
              e.key === "ArrowDown" ||
              (e.key === "Tab" && expanded && !e.shiftKey)
            ) {
              e.preventDefault();
              expand(true);
              requestAnimationFrame(() =>
                drop.current?.firstElementChild.focus(),
              );
            }
          }}
        >
          Collections <Icon name="down" />
        </button>
        <button onClick={() => play()}>Lookbook</button>
        <button onClick={() => open("account")}>Account</button>
      </nav>
      <div className="compact">
        <NavIcon name="menu" label="Menu" action="menu" />
        <NavIcon name="search" label="Search" action="search" />
      </div>
      <Brand />
      <div className="tools">
        <NavIcon
          name="search"
          label="Search"
          action="search"
          className="desktop"
        />
        <NavIcon
          name="heart"
          label="Wishlist"
          action="saved"
          count={saved.length}
        />
        <NavIcon
          name="bag"
          label="Shopping bag"
          action="bag"
          count={bag.reduce((n, line) => n + line.qty, 0)}
        />
      </div>
      <div ref={drop} className="drop" id="drop" hidden={!expanded}>
        <button onClick={() => shop()}>
          Shop all
          <Icon name="next" />
        </button>
        <CollectionLinks />
      </div>
    </header>
  );
}

export function Footer() {
  const { shop, open, play } = useStore();
  return (
    <footer>
      <div className="footmain">
        <div>
          <Brand />
        </div>
        <div>
          <h3>Collections</h3>
          <div id="footLinks">
            <CollectionLinks arrows={false} />
          </div>
        </div>
        <div>
          <h3>Explore</h3>
          <button onClick={() => shop("new")}>New Arrivals</button>
          <a href="#lookbook">The finer details</a>
          <button onClick={() => play()}>Lookbook</button>
          <button onClick={() => open("account")}>Account</button>
          <button onClick={() => open("saved")}>Wishlist</button>
          <button onClick={() => open("bag")}>Shopping Bag</button>
        </div>
        <div>
          <h3>SRR Fashions</h3>
          <p>
            Gambhiraopet, Rajanna Sircilla
            <br />
            Telangana 505304, India
          </p>
          <a href={"tel:+" + storePhone}>
            {"+" + storePhone.replace(/^(\d{2})(\d{5})(\d{5})$/, "$1 $2 $3")}
          </a>
          <a
            className="line"
            id="contact"
            href={whatsapp(
              "Hello SRR Fashions, I would like to know more about your collection.",
            )}
            target="_blank"
            rel="noopener noreferrer"
          >
            Chat on WhatsApp
          </a>
        </div>
      </div>
      <div className="footend">
        <span>© SRR Fashions</span>
        <Icon name="lotus" className="lotus" />
        <a href="#top">Back to top</a>
      </div>
    </footer>
  );
}
