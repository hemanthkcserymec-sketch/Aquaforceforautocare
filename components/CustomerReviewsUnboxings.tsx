"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { mediaUrl } from "@/lib/media";
import "./CustomerReviewsUnboxings.css";

interface CustomerVideoItem {
  id: number;
  title: string;
  desc: string;
  previewSrc: string;
  fullSrc: string;
  posterSrc: string;
}

const ASSET_PREFIX = "/aquaforceforautocare/customer-videos";

const CUSTOMER_VIDEOS: CustomerVideoItem[] = [
  {
    id: 1,
    title: "Home Charging Setup",
    desc: "Promec customer demo at Hyderabad",
    previewSrc: `${ASSET_PREFIX}/cust_1.mp4`,
    fullSrc: `${ASSET_PREFIX}/cust_1_full.mp4`,
    posterSrc: `${ASSET_PREFIX}/cust_1_poster.jpg`,
  },
  {
    id: 2,
    title: "Promec Unboxing at Bengaluru",
    desc: "AquaForce kit review by customer",
    previewSrc: `${ASSET_PREFIX}/cust_2.mp4`,
    fullSrc: `${ASSET_PREFIX}/cust_2_full.mp4`,
    posterSrc: `${ASSET_PREFIX}/cust_2_poster.jpg`,
  },
  {
    id: 3,
    title: "Multi-Nozzle Quick Setup",
    desc: "Customer walkthrough in Kerala",
    previewSrc: `${ASSET_PREFIX}/cust_3.mp4`,
    fullSrc: `${ASSET_PREFIX}/cust_3_full.mp4`,
    posterSrc: `${ASSET_PREFIX}/cust_3_poster.jpg`,
  },
  {
    id: 4,
    title: "Promec Full Box Unboxing",
    desc: "Unpacked in Delhi by customer",
    previewSrc: `${ASSET_PREFIX}/cust_4.mp4`,
    fullSrc: `${ASSET_PREFIX}/cust_4_full.mp4`,
    posterSrc: `${ASSET_PREFIX}/cust_4_poster.jpg`,
  },
  {
    id: 5,
    title: "Two-Wheeler Foam Wash",
    desc: "Live wash test at Gujarat",
    previewSrc: `${ASSET_PREFIX}/cust_5.mp4`,
    fullSrc: `${ASSET_PREFIX}/cust_5_full.mp4`,
    posterSrc: `${ASSET_PREFIX}/cust_5_poster.jpg`,
  },
  {
    id: 6,
    title: "Wide Fan-Jet Spray Test",
    desc: "Outdoor demo in Meghalaya",
    previewSrc: `${ASSET_PREFIX}/cust_6.mp4`,
    fullSrc: `${ASSET_PREFIX}/cust_6_full.mp4`,
    posterSrc: `${ASSET_PREFIX}/cust_6_poster.jpg`,
  },
  {
    id: 7,
    title: "High-Pressure Rinse Test",
    desc: "Scooter wash test at Gujarat",
    previewSrc: `${ASSET_PREFIX}/cust_7.mp4`,
    fullSrc: `${ASSET_PREFIX}/cust_7_full.mp4`,
    posterSrc: `${ASSET_PREFIX}/cust_7_poster.jpg`,
  },
];

export default function CustomerReviewsUnboxings() {
  const sectionRef = useRef<HTMLElement>(null);
  const maskRef = useRef<HTMLDivElement>(null);
  const modalVideoRef = useRef<HTMLVideoElement>(null);

  const [activeVideo, setActiveVideo] = useState<CustomerVideoItem | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const activeModalRef = useRef(false);
  const isHoveredRef = useRef(false);
  const isManualPausedRef = useRef(false);
  const isIntersectingRef = useRef(false);
  const isDownRef = useRef(false);
  const isDraggingHorizRef = useRef(false);
  const autoScrollPosRef = useRef(0);
  const cachedHalfWidthRef = useRef(0);
  const arrowResumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    activeModalRef.current = Boolean(activeVideo);
  }, [activeVideo]);

  const measureHalfWidth = useCallback(() => {
    const mask = maskRef.current;
    if (!mask) return 0;
    const cards = mask.querySelectorAll<HTMLElement>(".promec-reel-card");
    const halfCount = Math.floor(cards.length / 2);
    if (halfCount <= 0 || !cards[0] || !cards[halfCount]) {
      cachedHalfWidthRef.current = 0;
      return 0;
    }
    cachedHalfWidthRef.current = cards[halfCount].offsetLeft - cards[0].offsetLeft;
    return cachedHalfWidthRef.current;
  }, []);

  const getHalfWidth = useCallback(() => {
    return cachedHalfWidthRef.current > 0 ? cachedHalfWidthRef.current : measureHalfWidth();
  }, [measureHalfWidth]);

  const wrapScrollLeft = useCallback(() => {
    const mask = maskRef.current;
    if (!mask) return 0;
    const halfW = getHalfWidth();
    if (halfW <= 0) return 0;
    if (mask.scrollLeft >= halfW) {
      mask.scrollLeft = mask.scrollLeft % halfW;
      autoScrollPosRef.current = mask.scrollLeft;
    }
    return halfW;
  }, [getHalfWidth]);

  const updateVisibleVideos = useCallback(() => {
    const mask = maskRef.current;
    if (!mask) return;
    const videos = mask.querySelectorAll<HTMLVideoElement>(".promec-reel-card__video");

    if (activeModalRef.current || !isIntersectingRef.current) {
      videos.forEach((vid) => {
        if (!vid.paused) vid.pause();
      });
      return;
    }

    const maskRect = mask.getBoundingClientRect();
    let playingCount = 0;
    const maxPlaying = window.innerWidth <= 768 ? 1 : 2;

    videos.forEach((vid) => {
      if (!vid.getAttribute("src")) return;
      const card = vid.closest(".promec-reel-card");
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const isVisible = rect.right > maskRect.left && rect.left < maskRect.right;

      if (isVisible && playingCount < maxPlaying) {
        playingCount++;
        if (vid.paused) {
          vid.muted = true;
          vid.play().catch(() => {});
        }
      } else if (!vid.paused) {
        vid.pause();
      }
    });
  }, []);

  const pauseTemporarily = useCallback(
    (delayMs: number) => {
      isManualPausedRef.current = true;
      if (arrowResumeTimerRef.current) clearTimeout(arrowResumeTimerRef.current);
      arrowResumeTimerRef.current = setTimeout(() => {
        isManualPausedRef.current = false;
        wrapScrollLeft();
        if (maskRef.current) {
          autoScrollPosRef.current = maskRef.current.scrollLeft;
        }
      }, delayMs);
    },
    [wrapScrollLeft]
  );

  // Continuous infinite marquee + IntersectionObserver + video play budget
  useEffect(() => {
    const section = sectionRef.current;
    const mask = maskRef.current;
    if (!section || !mask) return;

    let rafId: number | null = null;
    let lastTickTime = 0;
    let visibilityTimer: ReturnType<typeof setInterval> | null = null;

    const tick = (now: number) => {
      if (!isIntersectingRef.current) {
        rafId = null;
        lastTickTime = 0;
        return;
      }
      if (lastTickTime) {
        const dt = Math.min((now - lastTickTime) / 1000, 0.1);
        if (
          !isHoveredRef.current &&
          !isManualPausedRef.current &&
          !isDownRef.current &&
          !activeModalRef.current
        ) {
          const halfW = getHalfWidth();
          if (halfW > 0) {
            autoScrollPosRef.current += 40 * dt;
            if (autoScrollPosRef.current >= halfW) {
              autoScrollPosRef.current -= halfW;
            }
            mask.scrollLeft = autoScrollPosRef.current;
          }
        }
      }
      lastTickTime = now;
      rafId = requestAnimationFrame(tick);
    };

    const startTicker = () => {
      if (rafId || !isIntersectingRef.current) return;
      autoScrollPosRef.current = mask.scrollLeft;
      lastTickTime = 0;
      rafId = requestAnimationFrame(tick);
    };

    const stopTicker = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
        lastTickTime = 0;
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isIntersectingRef.current = entry.isIntersecting;
          if (entry.isIntersecting) {
            wrapScrollLeft();
            autoScrollPosRef.current = mask.scrollLeft;
            startTicker();
            updateVisibleVideos();
            if (!visibilityTimer) {
              visibilityTimer = setInterval(updateVisibleVideos, 1200);
            }
          } else {
            stopTicker();
            if (visibilityTimer) {
              clearInterval(visibilityTimer);
              visibilityTimer = null;
            }
            isManualPausedRef.current = false;
            updateVisibleVideos();
          }
        });
      },
      { rootMargin: "100px 0px", threshold: 0.01 }
    );

    observer.observe(section);

    let resizeObs: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObs = new ResizeObserver(() => {
        measureHalfWidth();
      });
      resizeObs.observe(mask);
    }

    return () => {
      observer.disconnect();
      resizeObs?.disconnect();
      stopTicker();
      if (visibilityTimer) clearInterval(visibilityTimer);
      if (arrowResumeTimerRef.current) clearTimeout(arrowResumeTimerRef.current);
    };
  }, [getHalfWidth, measureHalfWidth, updateVisibleVideos, wrapScrollLeft]);

  // Lightbox modal lifecycle & Escape close
  useEffect(() => {
    if (!activeVideo) return;

    const vid = modalVideoRef.current;
    document.body.style.overflow = "hidden";
    updateVisibleVideos();

    if (vid) {
      vid.currentTime = 0;
      vid.muted = false;
      vid.play().then(
        () => setIsMuted(false),
        () => {
          vid.muted = true;
          vid.play().catch(() => {});
          setIsMuted(true);
        }
      );
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveVideo(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
      if (vid) {
        vid.pause();
      }
      setProgressPct(0);
    };
  }, [activeVideo, updateVisibleVideos]);

  // Resume teaser playback after modal closes
  useEffect(() => {
    if (!activeVideo && isIntersectingRef.current) {
      updateVisibleVideos();
    }
  }, [activeVideo, updateVisibleVideos]);

  const handlePrev = () => {
    const mask = maskRef.current;
    if (!mask) return;
    pauseTemporarily(1800);
    const halfW = getHalfWidth();
    if (halfW > 0 && mask.scrollLeft < 280) {
      mask.scrollLeft += halfW;
    }
    mask.scrollBy({ left: -260, behavior: "smooth" });
    setTimeout(() => {
      wrapScrollLeft();
      autoScrollPosRef.current = mask.scrollLeft;
      updateVisibleVideos();
    }, 380);
  };

  const handleNext = () => {
    const mask = maskRef.current;
    if (!mask) return;
    pauseTemporarily(1800);
    const halfW = getHalfWidth();
    if (halfW > 0 && mask.scrollLeft >= halfW) {
      mask.scrollLeft -= halfW;
    }
    mask.scrollBy({ left: 260, behavior: "smooth" });
    setTimeout(() => {
      wrapScrollLeft();
      autoScrollPosRef.current = mask.scrollLeft;
      updateVisibleVideos();
    }, 380);
  };

  const dragStartXRef = useRef(0);
  const dragStartYRef = useRef(0);
  const dragScrollLeftRef = useRef(0);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const mask = maskRef.current;
    if (!mask) return;
    isDownRef.current = true;
    isDraggingHorizRef.current = false;
    dragStartXRef.current = e.pageX;
    dragStartYRef.current = e.pageY;
    wrapScrollLeft();
    dragScrollLeftRef.current = mask.scrollLeft;
  };

  useEffect(() => {
    const handleMouseUp = () => {
      if (!isDownRef.current) return;
      isDownRef.current = false;
      setIsDragging(false);
      wrapScrollLeft();
      if (maskRef.current) {
        autoScrollPosRef.current = maskRef.current.scrollLeft;
      }
      updateVisibleVideos();
      setTimeout(() => {
        isDraggingHorizRef.current = false;
      }, 0);
    };
    window.addEventListener("mouseup", handleMouseUp);
    return () => window.removeEventListener("mouseup", handleMouseUp);
  }, [updateVisibleVideos, wrapScrollLeft]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const mask = maskRef.current;
    if (!isDownRef.current || !mask) return;
    const dx = e.pageX - dragStartXRef.current;
    const dy = e.pageY - dragStartYRef.current;

    if (!isDraggingHorizRef.current) {
      if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
        isDraggingHorizRef.current = true;
        setIsDragging(true);
      } else {
        return;
      }
    }

    e.preventDefault();
    const halfW = getHalfWidth();
    let target = dragScrollLeftRef.current - dx * 1.3;
    if (halfW > 0) {
      while (target < 0) {
        target += halfW;
        dragScrollLeftRef.current += halfW;
      }
      while (target >= halfW) {
        target -= halfW;
        dragScrollLeftRef.current -= halfW;
      }
    }
    mask.scrollLeft = target;
    autoScrollPosRef.current = target;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const mask = maskRef.current;
    if (!mask) return;
    if (Math.abs(e.deltaY) >= Math.abs(e.deltaX)) return;
    const halfW = getHalfWidth();
    let nextLeft = mask.scrollLeft + e.deltaX;
    if (halfW > 0) {
      if (nextLeft < 0) nextLeft += halfW;
      if (nextLeft >= halfW) nextLeft -= halfW;
    }
    mask.scrollLeft = nextLeft;
    autoScrollPosRef.current = mask.scrollLeft;
    updateVisibleVideos();
  };

  const renderCard = (item: CustomerVideoItem, isClone: boolean) => (
    <div
      key={`${isClone ? "clone" : "orig"}-${item.id}`}
      className="promec-reel-card promec-reel-card--customer"
      title="Watch Customer Video"
      aria-hidden={isClone || undefined}
      onClick={() => {
        if (!isDraggingHorizRef.current) {
          setActiveVideo(item);
        }
      }}
      onMouseEnter={(e) => {
        const vid = e.currentTarget.querySelector<HTMLVideoElement>(".promec-reel-card__video");
        if (vid && vid.getAttribute("src") && vid.paused) {
          vid.muted = true;
          vid.play().catch(() => {});
        }
      }}
    >
      <div className="promec-reel-card__inner">
        <video
          className="promec-reel-card__video"
          loop
          muted
          playsInline
          preload="none"
          src={isClone ? undefined : mediaUrl(item.previewSrc)}
          poster={mediaUrl(item.posterSrc)}
          onTimeUpdate={(e) => {
            const vid = e.currentTarget;
            if (vid.currentTime >= 5) {
              vid.currentTime = 0;
              if (vid.paused) vid.play().catch(() => {});
            }
          }}
        />
        <div className="promec-reel-card__bottom-info">
          <p className="promec-reel-card__card-title">{item.title}</p>
          <p className="promec-reel-card__card-desc">{item.desc}</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <section
        id="customer-videos"
        ref={sectionRef}
        className="promec-customer-videos-section"
        aria-label="All Customer Reviews, Unboxing & Product Videos"
      >
        <div className="promec-reels__container">
          <div className="promec-reels__header">
            <h2 className="promec-reels__title">
              <span className="promec-reels__title-line">Customer Reviews</span>{" "}
              <span className="promec-reels__title-line">&amp; Unboxings</span>
            </h2>
            <p className="promec-reels__subtitle">
              All customer reviews, unboxing, &amp; product using videos in real-world action across India
            </p>
          </div>

          <div className="promec-reels__carousel-wrap">
            <button
              type="button"
              className="promec-reels__nav-btn promec-reels__nav-btn--prev"
              aria-label="Previous Videos"
              onClick={handlePrev}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                width="20"
                height="20"
              >
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>

            <button
              type="button"
              className="promec-reels__nav-btn promec-reels__nav-btn--next"
              aria-label="Next Videos"
              onClick={handleNext}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                width="20"
                height="20"
              >
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>

            <div
              ref={maskRef}
              className={`promec-reels__track-mask${isDragging ? " is-dragging" : ""}`}
              onMouseEnter={() => {
                isHoveredRef.current = true;
              }}
              onMouseLeave={() => {
                isHoveredRef.current = false;
                if (maskRef.current) {
                  autoScrollPosRef.current = maskRef.current.scrollLeft;
                }
              }}
              onTouchStart={() => pauseTemporarily(2000)}
              onTouchEnd={() => {
                wrapScrollLeft();
                if (maskRef.current) {
                  autoScrollPosRef.current = maskRef.current.scrollLeft;
                }
              }}
              onScroll={() => {
                if (isManualPausedRef.current || isDownRef.current || isHoveredRef.current) {
                  wrapScrollLeft();
                  if (maskRef.current) {
                    autoScrollPosRef.current = maskRef.current.scrollLeft;
                  }
                }
                updateVisibleVideos();
              }}
              onWheel={handleWheel}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
            >
              <div className="promec-reels__track">
                {CUSTOMER_VIDEOS.map((item) => renderCard(item, false))}
                {CUSTOMER_VIDEOS.map((item) => renderCard(item, true))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Reels Interactive Lightbox Modal */}
      <div
        className={`promec-reel-modal${activeVideo ? " is-open" : ""}`}
        aria-hidden={!activeVideo}
        role="dialog"
        aria-modal="true"
      >
        <div className="promec-reel-modal__backdrop" onClick={() => setActiveVideo(null)} />
        <div className="promec-reel-modal__dialog">
          <button
            type="button"
            className="promec-reel-modal__close"
            onClick={() => setActiveVideo(null)}
            aria-label="Close modal"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              width="20"
              height="20"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          <div className="promec-reel-modal__video-box">
            {activeVideo && (
              <video
                ref={modalVideoRef}
                className="promec-reel-modal__video"
                src={mediaUrl(activeVideo.fullSrc)}
                poster={mediaUrl(activeVideo.posterSrc)}
                playsInline
                loop
                onClick={(e) => {
                  const vid = e.currentTarget;
                  if (vid.paused) vid.play().catch(() => {});
                }}
                onTimeUpdate={(e) => {
                  const vid = e.currentTarget;
                  if (vid.duration) {
                    setProgressPct((vid.currentTime / vid.duration) * 100);
                  }
                }}
              />
            )}

            <div className="promec-reel-modal__controls">
              <div
                className="promec-reel-modal__progress-bar"
                onClick={(e) => {
                  const vid = modalVideoRef.current;
                  if (!vid || !vid.duration) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  vid.currentTime = pos * vid.duration;
                }}
              >
                <div
                  className="promec-reel-modal__progress-fill"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <button
                type="button"
                className="promec-reel-modal__btn"
                aria-label="Mute/Unmute"
                onClick={() => {
                  const vid = modalVideoRef.current;
                  if (!vid) return;
                  vid.muted = !vid.muted;
                  setIsMuted(vid.muted);
                }}
              >
                {isMuted ? (
                  <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                    <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                    <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
