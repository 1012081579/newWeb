(() => {
  const { gsap } = window;

  if (!gsap) {
    return;
  }

  document.documentElement.dataset.gsapReady = "true";

  const animatedProps = new Set([
    "x",
    "y",
    "scale",
    "scaleX",
    "scaleY",
    "rotation",
    "rotationX",
    "rotationY",
  ]);
  const staticVars = (vars) =>
    Object.fromEntries(
      Object.entries(vars).filter(([prop]) => !animatedProps.has(prop)),
    );

  const listen = (target, type, handler) => {
    target.addEventListener(type, handler);
    return () => target.removeEventListener(type, handler);
  };

  gsap.defaults({
    duration: 0.34,
    ease: "power3.out",
    overwrite: "auto",
  });

  const media = gsap.matchMedia();

  media.add(
    {
      all: "(min-width: 0px)",
      reduceMotion: "(prefers-reduced-motion: reduce)",
    },
    (context) => {
      const { reduceMotion } = context.conditions;
      const cleanups = [];
      const varsFor = (vars) => (reduceMotion ? staticVars(vars) : vars);
      const duration = reduceMotion ? 0 : undefined;

      document.documentElement.dataset.hoverReady = "true";

      const runIntroAnimation = () => {
        const statNumbers = gsap.utils.toArray(".stat-number");
        const statsRow = document.querySelector(".stats-row");
        const talentCta = document.querySelector(".talent-cta");
        const revealItems = gsap.utils
          .toArray(
            ".site-header, .hero-title > span, .title-rule, .mission-row, .service-card, .portrait-frame",
          )
          .sort((first, second) => {
            const firstRect = first.getBoundingClientRect();
            const secondRect = second.getBoundingClientRect();
            return firstRect.top - secondRect.top || firstRect.left - secondRect.left;
          });

        statNumbers.forEach((number) => {
          number.textContent = reduceMotion ? number.dataset.target : "0";
        });

        if (reduceMotion) {
          gsap.set([...revealItems, statsRow, talentCta].filter(Boolean), {
            autoAlpha: 1,
            y: 0,
          });
          document.documentElement.dataset.introReady = "true";
          return;
        }

        gsap.set([...revealItems, statsRow, talentCta].filter(Boolean), {
          autoAlpha: 0,
          y: -16,
        });
        gsap.set(statNumbers, {
          y: 8,
          autoAlpha: 0.55,
        });

        const intro = gsap.timeline({
          defaults: {
            ease: "power3.out",
          },
          onComplete: () => {
            statNumbers.forEach((number) => {
              number.textContent = number.dataset.target;
            });
            document.documentElement.dataset.introReady = "true";
          },
        });

        intro.to(revealItems, {
          autoAlpha: 1,
          y: 0,
          duration: 0.56,
          stagger: {
            each: 0.075,
            from: "start",
          },
        });

        if (statsRow) {
          intro.to(statsRow, {
            autoAlpha: 1,
            y: 0,
            duration: 0.54,
          }, "-=0.08");
        }

        if (talentCta) {
          intro.to(talentCta, {
            autoAlpha: 1,
            y: 0,
            duration: 0.48,
          }, "-=0.32");
        }

        const counterTimeline = gsap.timeline();
        statNumbers.forEach((number) => {
          const state = { value: 0 };
          const target = Number(number.dataset.target || 0);

          counterTimeline.to(state, {
            value: target,
            duration: target >= 100 ? 1.18 : 1.02,
            ease: "power2.out",
            snap: {
              value: 1,
            },
            onUpdate: () => {
              number.textContent = String(Math.round(state.value));
            },
            onComplete: () => {
              number.textContent = String(target);
            },
          }, 0);
        });

        counterTimeline.fromTo(statNumbers, {
          y: 10,
          autoAlpha: 0.45,
        }, {
          y: 0,
          autoAlpha: 1,
          duration: 0.82,
          ease: "power3.out",
        }, 0);

        intro.add(counterTimeline, "-=0.08");
      };

      runIntroAnimation();

      gsap.set(".interactive-text", { "--link-line-scale": 0 });
      gsap.set(".interactive-button", {
        force3D: true,
        transformOrigin: "center center",
      });

      gsap.utils.toArray(".interactive-text").forEach((link) => {
        const enter = () => {
          gsap.to(link, {
            ...varsFor({ y: -1, autoAlpha: 0.68, "--link-line-scale": 1 }),
            duration: reduceMotion ? 0 : 0.28,
            ease: "power2.out",
          });
        };
        const leave = () => {
          gsap.to(link, {
            ...varsFor({ y: 0, autoAlpha: 1, "--link-line-scale": 0 }),
            duration: reduceMotion ? 0 : 0.32,
            ease: "power2.out",
          });
        };

        cleanups.push(
          listen(link, "mouseenter", enter),
          listen(link, "mouseleave", leave),
          listen(link, "focus", enter),
          listen(link, "blur", leave),
        );
      });

      const wireButton = ({
        element,
        enterVars,
        leaveVars,
        pressScale = 0.985,
        details = [],
      }) => {
        const enter = () => {
          gsap.to(element, {
            ...varsFor(enterVars),
            duration,
          });
          details.forEach(({ target, vars, duration: detailDuration }) => {
            if (target) {
              gsap.to(target, {
                ...varsFor(vars),
                duration: reduceMotion ? 0 : detailDuration,
              });
            }
          });
        };

        const leave = () => {
          gsap.to(element, {
            ...varsFor(leaveVars),
            duration,
          });
          details.forEach(({ target, leave, duration: detailDuration }) => {
            if (target) {
              gsap.to(target, {
                ...varsFor(leave),
                duration: reduceMotion ? 0 : detailDuration,
              });
            }
          });
        };

        const press = () => {
          if (!reduceMotion) {
            gsap.to(element, {
              scale: pressScale,
              duration: 0.12,
              ease: "power2.out",
            });
          }
        };

        const release = () => {
          if (element.matches(":hover") || document.activeElement === element) {
            enter();
          } else {
            leave();
          }
        };

        cleanups.push(
          listen(element, "mouseenter", enter),
          listen(element, "mouseleave", leave),
          listen(element, "focus", enter),
          listen(element, "blur", leave),
          listen(element, "pointerdown", press),
          listen(element, "pointerup", release),
          listen(element, "pointercancel", leave),
        );
      };

      gsap.utils.toArray(".join-button").forEach((button) => {
        wireButton({
          element: button,
          enterVars: {
            y: -1,
            scale: 1.035,
            backgroundColor: "#000",
            borderColor: "#000",
            boxShadow: "0 12px 24px rgba(0, 0, 0, 0.11)",
            color: "#fff",
          },
          leaveVars: {
            y: 0,
            scale: 1,
            backgroundColor: "rgba(0, 0, 0, 0)",
            borderColor: "#000",
            boxShadow: "0 0 0 rgba(0, 0, 0, 0)",
            color: "#000",
          },
        });
      });

      gsap.utils.toArray(".talent-cta").forEach((button) => {
        const circle = button.querySelector("img");
        const label = button.querySelector(".talent-cta-label");
        const getSwapOffsets = () => {
          const buttonRect = button.getBoundingClientRect();
          const labelRect = label.getBoundingClientRect();
          const circleRect = circle.getBoundingClientRect();
          const edgeInset = Math.max(2, (buttonRect.height - circleRect.width) / 2);
          const circleTargetLeft = buttonRect.left + edgeInset;
          const labelTargetLeft = buttonRect.right - edgeInset - labelRect.width;

          return {
            circleX: circleTargetLeft - circleRect.left,
            labelX: labelTargetLeft - labelRect.left,
          };
        };

        const enter = () => {
          const { circleX, labelX } = getSwapOffsets();
          gsap.to(button, {
            backgroundColor: "#000",
            boxShadow: "0 0 0 rgba(0, 0, 0, 0)",
            scale: 1,
            y: 0,
            duration: reduceMotion ? 0 : 0.1,
          });
          gsap.to(circle, {
            ...varsFor({ x: circleX, rotation: -360 }),
            duration: reduceMotion ? 0 : 0.52,
            ease: "power3.inOut",
          });
          gsap.to(label, {
            ...varsFor({ x: labelX }),
            duration: reduceMotion ? 0 : 0.52,
            ease: "power3.inOut",
          });
        };
        const leave = () => {
          gsap.to([circle, label], {
            ...varsFor({ x: 0, rotation: 0 }),
            duration: reduceMotion ? 0 : 0.46,
            ease: "power3.inOut",
          });
        };

        cleanups.push(
          listen(button, "mouseenter", enter),
          listen(button, "mouseleave", leave),
          listen(button, "focus", enter),
          listen(button, "blur", leave),
        );
      });

      gsap.utils.toArray(".service-cards").forEach((group) => {
        const cards = gsap.utils.toArray(group.querySelectorAll(".service-card"));
        const orange = "#db7c0a";
        const gray = "#d9d9d9";
        const setCardColors = (activeCard = null) => {
          cards.forEach((card) => {
            const isDefaultOrange = card.classList.contains("service-card-orange");
            const shouldBeOrange = activeCard ? card === activeCard : isDefaultOrange;
            gsap.to(card.querySelector(".card-bg-fill"), {
              fill: shouldBeOrange ? orange : gray,
              duration: reduceMotion ? 0 : 0.28,
              ease: "power2.out",
            });
          });
        };

        cards.forEach((card) => {
          const arrow = card.querySelector(".card-arrow");
          const icon = card.querySelector(".card-icon");
          const enter = () => {
            setCardColors(card);
            gsap.to(arrow, {
              ...varsFor({ x: 6, y: -6, scale: 1.06 }),
              duration: reduceMotion ? 0 : 0.28,
              ease: "power2.out",
            });
            gsap.to(icon, {
              ...varsFor({ rotation: 8, scale: 1.05 }),
              duration: reduceMotion ? 0 : 0.32,
              ease: "power2.out",
            });
          };
          const leave = () => {
            gsap.to(arrow, {
              ...varsFor({ x: 0, y: 0, scale: 1 }),
              duration: reduceMotion ? 0 : 0.3,
              ease: "power2.out",
            });
            gsap.to(icon, {
              ...varsFor({ rotation: 0, scale: 1 }),
              duration: reduceMotion ? 0 : 0.3,
              ease: "power2.out",
            });
          };

          cleanups.push(
            listen(card, "mouseenter", enter),
            listen(card, "focus", enter),
            listen(card, "mouseleave", leave),
            listen(card, "blur", () => {
              leave();
              if (!group.matches(":hover")) {
                setCardColors();
              }
            }),
          );
        });

        cleanups.push(listen(group, "mouseleave", () => setCardColors()));
      });

      gsap.utils.toArray(".portrait-frame").forEach((frame) => {
        const portrait = frame.querySelector(".portrait");

        if (!portrait) {
          return;
        }

        gsap.set(portrait, {
          force3D: true,
          transformPerspective: 900,
          transformOrigin: "center center",
        });

        if (reduceMotion) {
          return;
        }

        const moveX = gsap.quickTo(portrait, "x", {
          duration: 0.46,
          ease: "power3.out",
        });
        const moveY = gsap.quickTo(portrait, "y", {
          duration: 0.46,
          ease: "power3.out",
        });
        const rotateX = gsap.quickTo(portrait, "rotationX", {
          duration: 0.52,
          ease: "power3.out",
        });
        const rotateY = gsap.quickTo(portrait, "rotationY", {
          duration: 0.52,
          ease: "power3.out",
        });
        const stretchX = gsap.quickTo(portrait, "scaleX", {
          duration: 0.52,
          ease: "power3.out",
        });
        const stretchY = gsap.quickTo(portrait, "scaleY", {
          duration: 0.52,
          ease: "power3.out",
        });

        const enter = () => {
          gsap.to(portrait, {
            autoAlpha: 1,
            duration: 0.28,
            ease: "power2.out",
          });
        };

        const move = (event) => {
          const rect = frame.getBoundingClientRect();
          const relativeX = (event.clientX - rect.left) / rect.width - 0.5;
          const relativeY = (event.clientY - rect.top) / rect.height - 0.5;
          const clampedX = gsap.utils.clamp(-0.5, 0.5, relativeX);
          const clampedY = gsap.utils.clamp(-0.5, 0.5, relativeY);
          const intensity = Math.min(
            1,
            Math.hypot(clampedX, clampedY) / 0.58,
          );

          moveX(clampedX * 18);
          moveY(clampedY * 12);
          rotateY(clampedX * 11);
          rotateX(clampedY * -9);
          stretchX(1 + Math.abs(clampedX) * 0.032 + intensity * 0.006);
          stretchY(1 + Math.abs(clampedY) * 0.02);
        };

        const leave = () => {
          gsap.to(portrait, {
            x: 0,
            y: 0,
            rotationX: 0,
            rotationY: 0,
            scaleX: 1,
            scaleY: 1,
            duration: 0.68,
            ease: "elastic.out(1, 0.55)",
          });
        };

        cleanups.push(
          listen(frame, "mouseenter", enter),
          listen(frame, "mousemove", move),
          listen(frame, "mouseleave", leave),
        );
      });

      return () => cleanups.forEach((cleanup) => cleanup());
    },
  );
})();
