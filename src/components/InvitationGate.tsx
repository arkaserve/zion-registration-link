"use client";
import { useEffect, useState } from "react";
import styles from "./InvitationGate.module.css";
import { EVENT_CONFIG } from "@/types/registration";

// Edit the invitation here.
const DETAILS = {
  theme: EVENT_CONFIG.theme,
  themeReference: EVENT_CONFIG.themeReference,
  themeTelugu: EVENT_CONFIG.themeTelugu,
  themeTeluguReference: EVENT_CONFIG.themeTeluguReference,
  closingVerse: "Behold, how good and how pleasant it is for brethren to dwell together in unity!",
  closingReference: "Psalm 133:1",
  venue: "Courtyard by Marriott Allen",
  address: "Allen, Texas, USA",
  morning: "",
  evening: "",
  contact: "contact@zionprayerhouse.org",
};

const TBA = "To be announced";

export default function InvitationGate({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(true);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <>
      <div inert={open}>{children}</div>

      {open && (
        <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="invitation-title">
          <div className={styles.card}>
            <div className={styles.content}>
              <p className={styles.themeLabel}>THEME</p>
              <p className={`${styles.band} ${styles.serif}`}>
                “{DETAILS.theme}”<span>{DETAILS.themeReference}</span>
                <span lang="te" className={styles.telugu}>
                  “{DETAILS.themeTelugu}”<span>{DETAILS.themeTeluguReference}</span>
                </span>
              </p>

              <div className={styles.sheet}>
                <p className={`${styles.invite} ${styles.serif}`}>We lovingly invite you to attend</p>
                <h2 id="invitation-title" className={`${styles.title} ${styles.serif}`}>
                  <span className={styles.the}>The</span>{" "}
                  <span className={styles.name}>Holy Convocation</span>{" "}
                  <span className={styles.year}>2027</span>
                </h2>
                <p className={styles.held}>to be held, God willing, at</p>
                <p className={`${styles.venue} ${styles.serif}`}>{DETAILS.venue}</p>
                <p className={styles.address}>{DETAILS.address}</p>

                <div className={styles.columns}>
                  <div>
                    <p className={styles.heading}>DATE</p>
                    <p className={styles.strong}>
                      27th – 31st May 2027
                      <br />
                      Thursday to Monday
                    </p>
                  </div>
                  <div>
                    <p className={styles.heading}>TIMING</p>
                    {DETAILS.morning || DETAILS.evening ? (
                      <p className={styles.strong}>
                        Morning – {DETAILS.morning || TBA}
                        <br />
                        Evening – {DETAILS.evening || TBA}
                      </p>
                    ) : (
                      <p className={styles.strong}>
                        Morning &amp; Evening
                        <br />
                        Meetings
                      </p>
                    )}
                  </div>
                </div>

                <p className={`${styles.message} ${styles.full}`}>
                  Other meetings will be held as the Lord leads. Please inform us in advance of your arrival by
                  registering, and bring your Bible. Airport and hotel pickup is available on request, and
                  accommodation details will be announced. We request that nobody may miss the message. Please
                  make a special effort to be with us in the Lord’s House for the full period, 27th to 31st May 2027.
                </p>
                <p className={`${styles.message} ${styles.short}`}>
                  Please register in advance and bring your Bible. Pickup is available on request. Do join us
                  for all five days.
                </p>

                <p className={styles.sign}>
                  In His Grace,
                  <span className={styles.line}>
                    <strong>Bro. Sudhakar Gaddam</strong> (Pastor | Servant of God)
                  </span>
                  <span className={styles.line}>&amp; Elders &amp; Believers, Zion Prayer House, Dallas</span>
                </p>
                <p className={styles.contact}>Contact: {DETAILS.contact || TBA}</p>
              </div>

              <p className={`${styles.band} ${styles.serif} ${styles.closing}`}>
                “{DETAILS.closingVerse}”<span>{DETAILS.closingReference}</span>
              </p>
            </div>

            <div className={styles.footer}>
              <button type="button" className={styles.button} onClick={() => setOpen(false)}>
                Proceed to Registration →
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
