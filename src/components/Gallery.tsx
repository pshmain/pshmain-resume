import { useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from 'react';
import { companyName, resume, type Callout, type ShowcaseRole } from '@/data/resume';
import { findShot, type ShotImage } from '@/assets/shots';
import { cx } from '@/lib/cx';
import { BrowserFrame, PhoneFrame } from '@/components/DeviceFrame';
import { Icon } from '@/components/Icon';
import styles from './Gallery.module.css';

interface Zoomable extends ShotImage {
  alt: string;
}

interface Resolved {
  label: string;
  desktop: Zoomable;
  phone?: Zoomable;
  callouts: Callout[];
}

/** "https://www.example.com/a/" -> "example.com/a", for the browser frame's address pill. */
function addressOf(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
}

/** The role's slides with their files looked up; a slide whose capture is missing is dropped. */
function resolveSlides(role: ShowcaseRole): Resolved[] {
  return role.showcase.slides.flatMap((slide): Resolved[] => {
    const desktop = findShot(role.id, slide.page, 'desktop');
    if (!desktop) return [];
    const phone = findShot(role.id, slide.page, 'phone');
    return [
      {
        label: slide.label,
        callouts: slide.callouts ?? [],
        desktop: { ...desktop, alt: slide.alt.desktop },
        ...(phone && { phone: { ...phone, alt: slide.alt.phone ?? '' } }),
      },
    ];
  });
}

/** Whether a role has any captured page to show; a role without one gets no gallery. */
export function hasGallery(role: ShowcaseRole): boolean {
  return resolveSlides(role).length > 0;
}

interface Props {
  role: ShowcaseRole;
}

/**
 * Detail views: one captured page at a time, desktop in a browser frame with the phone capture
 * overlapping it, and numbered callout balloons keyed to notes below. Previous/next and labelled
 * slide buttons switch pages; screenshots open full size in a <dialog>. Without JavaScript every
 * slide shows, stacked, and each screenshot is a plain link to its file.
 */
export function Gallery({ role }: Props) {
  const { ui } = resume;
  const slides = resolveSlides(role);
  const zoomables = slides.flatMap((s) => [s.desktop, ...(s.phone ? [s.phone] : [])]);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const step = (delta: number): void => setIndex((i) => (i + delta + slides.length) % slides.length);
  const zoomStep = (delta: number): void =>
    setZoom((z) => (z === null ? z : (z + delta + zoomables.length) % zoomables.length));

  const open = (image: Zoomable) => (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setZoom(zoomables.indexOf(image));
    dialog.current?.showModal();
  };

  const onStageKey = (e: KeyboardEvent<HTMLDivElement>): void => {
    if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else return;
    e.preventDefault();
  };

  // The dialog sits inside the gallery in the React tree, so its arrow keys must not also
  // reach onStageKey and change the slide behind it.
  const onDialogKey = (e: KeyboardEvent<HTMLDialogElement>): void => {
    e.stopPropagation();
    if (e.key === 'ArrowRight') zoomStep(1);
    else if (e.key === 'ArrowLeft') zoomStep(-1);
  };

  const zoomed = zoom === null ? undefined : zoomables[zoom];

  const zoomLink = (image: Zoomable, className?: string) => (
    <a href={image.src} className={cx(styles.zoom, className)} onClick={open(image)}>
      <img
        src={image.src}
        width={image.width}
        height={image.height}
        alt={image.alt}
        loading="lazy"
        decoding="async"
        className={styles.image}
      />
      <span className={styles.zoomHint} aria-hidden="true">
        <Icon name="expand" />
      </span>
      <span className="sr-only">{ui.openFull}</span>
    </a>
  );

  return (
    <div className={styles.gallery} role="group" aria-label={`${companyName(role)}: ${ui.gallery}`} onKeyDown={onStageKey}>
      <div className={styles.stage}>
        {slides.map((slide, i) => (
          <figure key={slide.label} className={styles.slide} data-current={i === index || undefined}>
            <div className={cx(styles.pair, slide.phone && styles.withPhone)}>
              {/* A role with no live site to visit gets a plain address, not a link. */}
              <BrowserFrame
                address={slide.desktop.address ?? addressOf(slide.desktop.url)}
                url={role.href && slide.desktop.url ? slide.desktop.url : undefined}
              >
                <div className={styles.shot} data-watch>
                  {zoomLink(slide.desktop)}
                  {slide.callouts.length > 0 && (
                    <ol className={styles.balloons} aria-hidden="true">
                      {slide.callouts.map((c, n) => (
                        <li
                          key={c.note}
                          className={styles.balloon}
                          style={{ left: `${c.x}%`, top: `${c.y}%`, '--n': n } as CSSProperties}
                        >
                          {n + 1}
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </BrowserFrame>
              {slide.phone && (
                <div className={styles.phoneSlot}>
                  <PhoneFrame>{zoomLink(slide.phone, styles.phoneShot)}</PhoneFrame>
                </div>
              )}
            </div>
            <figcaption className={styles.caption}>
              <span className={styles.captionLabel}>{slide.label}</span>
              {slide.callouts.length > 0 && (
                <ol className={styles.legend}>
                  {slide.callouts.map((c, n) => (
                    <li key={c.note}>
                      <span className={styles.legendNo} aria-hidden="true">
                        {n + 1}
                      </span>
                      {c.note}
                    </li>
                  ))}
                </ol>
              )}
            </figcaption>
          </figure>
        ))}
      </div>

      {slides.length > 1 && (
        <div className={styles.controls}>
          <button type="button" className={styles.arrowButton} onClick={() => step(-1)}>
            <Icon name="chevronLeft" />
            <span className="sr-only">{ui.previous}</span>
          </button>
          <ul className={styles.picker} role="list">
            {slides.map((slide, i) => (
              <li key={slide.label}>
                <button
                  type="button"
                  className={styles.pick}
                  aria-current={i === index || undefined}
                  onClick={() => setIndex(i)}
                >
                  {slide.label}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className={styles.arrowButton} onClick={() => step(1)}>
            <Icon name="chevronRight" />
            <span className="sr-only">{ui.next}</span>
          </button>
        </div>
      )}

      {zoomables.length > 0 && (
        <dialog
          ref={dialog}
          className={styles.lightbox}
          aria-label={`${companyName(role)}: ${ui.gallery}`}
          onClose={() => setZoom(null)}
          onKeyDown={onDialogKey}
          onClick={(e) => {
            if (e.target === e.currentTarget) dialog.current?.close();
          }}
        >
          {zoomed && (
            <figure className={styles.zoomFigure}>
              <img
                src={zoomed.src}
                width={zoomed.width}
                height={zoomed.height}
                alt={zoomed.alt}
                className={styles.zoomImage}
              />
              <figcaption className={styles.zoomCaption}>
                {ui.slideCount.replace('{n}', String((zoom ?? 0) + 1)).replace('{total}', String(zoomables.length))}
                {ui.roleSeparator}
                {zoomed.alt}
              </figcaption>
            </figure>
          )}
          <button type="button" className={styles.close} onClick={() => dialog.current?.close()}>
            <Icon name="close" />
            <span className="sr-only">{ui.close}</span>
          </button>
          {zoomables.length > 1 && (
            <>
              <button type="button" className={cx(styles.zoomNav, styles.zoomPrev)} onClick={() => zoomStep(-1)}>
                <Icon name="chevronLeft" />
                <span className="sr-only">{ui.previous}</span>
              </button>
              <button type="button" className={cx(styles.zoomNav, styles.zoomNext)} onClick={() => zoomStep(1)}>
                <Icon name="chevronRight" />
                <span className="sr-only">{ui.next}</span>
              </button>
            </>
          )}
        </dialog>
      )}
    </div>
  );
}
