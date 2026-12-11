/* 全站仅使用原生 JavaScript，无第三方依赖。 */
(function () {
  "use strict";

  var root = document.documentElement;
  var menuToggle = document.querySelector(".menu-toggle");
  var navLinks = document.querySelector(".nav-links");
  var mobileQuery = window.matchMedia("(max-width: 640px)");
  var reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var siteHeader = document.querySelector(".site-header");

  // 液态玻璃能力探测：只在真正支持时才挂类，避免不支持的浏览器拿到无效规则。
  // backdrop-filter: url() 仅 Chromium 支持，Safari / Firefox 会静默失败并只看到 blur 档。
  (function () {
    if (typeof window.CSS === "undefined" || typeof window.CSS.supports !== "function") {
      root.classList.add("no-backdrop");
      return;
    }
    var supportsBackdrop = CSS.supports("backdrop-filter", "blur(1px)") ||
                           CSS.supports("-webkit-backdrop-filter", "blur(1px)");
    var supportsSvgBackdrop = CSS.supports("backdrop-filter", "url(#lg-refract)") ||
                              CSS.supports("-webkit-backdrop-filter", "url(#lg-refract)");
    if (!supportsBackdrop) {
      root.classList.add("no-backdrop");
      return;
    }
    if (supportsSvgBackdrop) {
      root.classList.add("has-refract");
    }
  })();

  // 拆分展示文字；保留完整的无障碍名称，避免读屏器逐字朗读姓名。
  document.querySelectorAll("[data-split]").forEach(function (element) {
    var text = element.textContent.trim();
    element.textContent = "";
    element.setAttribute("aria-label", text);
    Array.prototype.forEach.call(text, function (character, index) {
      var span = document.createElement("span");
      span.className = "char";
      span.style.setProperty("--i", index);
      span.setAttribute("aria-hidden", "true");
      span.textContent = character;
      element.appendChild(span);
    });
  });

  // 滚动后提供轻量层次，不遮挡正文。
  if (siteHeader) {
    var headerTicking = false;
    var updateHeader = function () {
      siteHeader.classList.toggle("is-scrolled", window.scrollY > 12);
      headerTicking = false;
    };
    var requestHeaderUpdate = function () {
      if (!headerTicking) {
        window.requestAnimationFrame(updateHeader);
        headerTicking = true;
      }
    };
    window.addEventListener("scroll", requestHeaderUpdate, { passive: true });
    updateHeader();
  }

  // JS 正常运行后才启用汉堡菜单；无 JS 时导航链接自动换行并保持可见。
  if (menuToggle && navLinks) {
    root.classList.add("js");
    menuToggle.hidden = false;

    var setMenuState = function (isOpen) {
      var shouldOpen = isOpen && mobileQuery.matches;
      menuToggle.setAttribute("aria-expanded", String(shouldOpen));
      menuToggle.setAttribute("aria-label", shouldOpen ? "收起导航菜单" : "展开导航菜单");
      navLinks.classList.toggle("is-open", shouldOpen);
      document.body.classList.toggle("menu-open", shouldOpen);
    };

    menuToggle.addEventListener("click", function () {
      setMenuState(menuToggle.getAttribute("aria-expanded") !== "true");
    });

    navLinks.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        setMenuState(false);
      }
    });

    document.addEventListener("click", function (event) {
      if (!event.target.closest(".nav")) {
        setMenuState(false);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
        setMenuState(false);
        menuToggle.focus();
      }
    });

    var handleViewportChange = function () {
      if (!mobileQuery.matches) {
        setMenuState(false);
      }
    };

    if (typeof mobileQuery.addEventListener === "function") {
      mobileQuery.addEventListener("change", handleViewportChange);
    } else {
      mobileQuery.addListener(handleViewportChange);
    }
  }

  // 根据滚动位置高亮当前板块。
  var sectionLinks = Array.prototype.slice.call(document.querySelectorAll(".nav-links a[data-section]"));
  var trackedSections = sectionLinks.map(function (link) {
    return {
      id: link.getAttribute("data-section"),
      element: document.getElementById(link.getAttribute("data-section"))
    };
  }).filter(function (item) {
    return item.element;
  });

  if (trackedSections.length) {
    var scrollTicking = false;
    var activeSectionId = "";

    var updateActiveLink = function () {
      var headerHeight = siteHeader ? siteHeader.offsetHeight : 0;
      var readingLine = window.scrollY + headerHeight + window.innerHeight * 0.28;
      var currentId = "";

      trackedSections.forEach(function (item) {
        if (item.element.offsetTop <= readingLine) {
          currentId = item.id;
        }
      });

      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        currentId = trackedSections[trackedSections.length - 1].id;
      }

      if (currentId === activeSectionId) {
        scrollTicking = false;
        return;
      }

      activeSectionId = currentId;
      sectionLinks.forEach(function (link) {
        var isActive = link.getAttribute("data-section") === currentId;
        link.classList.toggle("is-active", isActive);
        if (isActive) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      });
      scrollTicking = false;
    };

    var requestActiveLinkUpdate = function () {
      if (!scrollTicking) {
        window.requestAnimationFrame(updateActiveLink);
        scrollTicking = true;
      }
    };

    window.addEventListener("scroll", requestActiveLinkUpdate, { passive: true });
    window.addEventListener("resize", requestActiveLinkUpdate);
    updateActiveLink();
  }

  // 滚动淡入：默认内容可见，观察器初始化成功后才启用隐藏样式。
  var revealItems = document.querySelectorAll("[data-reveal]");
  var revealObserver;
  var showAllItems = function () {
    revealItems.forEach(function (item) {
      item.classList.add("is-visible");
    });
  };

  if ("IntersectionObserver" in window && !reducedMotionQuery.matches) {
    // 兜底先于观察器初始化，避免脚本或截图环境未触发回调时正文空白。
    window.setTimeout(showAllItems, 1600);

    try {
      revealObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      }, {
        threshold: 0.08,
        rootMargin: "0px 0px -6% 0px"
      });

      revealItems.forEach(function (item) {
        revealObserver.observe(item);
      });
      root.classList.add("motion-ready");

      revealItems.forEach(function (item) {
        if (item.getBoundingClientRect().top < window.innerHeight * 0.94) {
          item.classList.add("is-visible");
          revealObserver.unobserve(item);
        }
      });
    } catch (error) {
      root.classList.remove("motion-ready");
      showAllItems();
    }
  } else {
    showAllItems();
  }

  // 数字滚动；HTML 中保留真实数值，无 JS 时也不会显示为 0。
  var counters = document.querySelectorAll("[data-count]");
  var countObserver;
  var showFinalCounts = function () {
    counters.forEach(function (element) {
      element.textContent = element.getAttribute("data-count");
    });
  };
  var runCount = function (element) {
    if (element.dataset.counted) {
      return;
    }
    element.dataset.counted = "1";
    var target = parseInt(element.getAttribute("data-count"), 10) || 0;
    if (reducedMotionQuery.matches) {
      element.textContent = String(target);
      return;
    }

    var start = null;
    var duration = 1400;
    var step = function (timestamp) {
      if (!start) {
        start = timestamp;
      }
      var progress = Math.min((timestamp - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = String(Math.round(target * eased));
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  };

  if ("IntersectionObserver" in window && !reducedMotionQuery.matches) {
    try {
      countObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            runCount(entry.target);
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.4 });
      counters.forEach(function (element) {
        countObserver.observe(element);
      });
    } catch (error) {
      showFinalCounts();
    }
  } else {
    showFinalCounts();
  }

  // 观察器未触发时也必须展示真实结果。
  window.setTimeout(function () {
    counters.forEach(function (element) {
      if (!element.dataset.counted) {
        element.textContent = element.getAttribute("data-count");
      }
    });
  }, 2400);

  // 用户运行期间切换为“减少动态效果”时立即终止观察并显示全部内容。
  var handleMotionPreference = function (event) {
    if (event.matches) {
      if (revealObserver) {
        revealObserver.disconnect();
      }
      if (countObserver) {
        countObserver.disconnect();
      }
      root.classList.remove("motion-ready");
      showAllItems();
      showFinalCounts();
      document.querySelectorAll("[data-magnet]").forEach(function (element) {
        element.style.transform = "";
      });
    }
  };
  if (typeof reducedMotionQuery.addEventListener === "function") {
    reducedMotionQuery.addEventListener("change", handleMotionPreference);
  } else {
    reducedMotionQuery.addListener(handleMotionPreference);
  }

  // 克制的磁吸反馈，仅在精细指针且未要求减少动态效果时启用。
  if (!reducedMotionQuery.matches && window.matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll("[data-magnet]").forEach(function (element) {
      element.addEventListener("pointermove", function (event) {
        var rect = element.getBoundingClientRect();
        var x = (event.clientX - rect.left - rect.width / 2) * 0.12;
        var y = (event.clientY - rect.top - rect.height / 2) * 0.2;
        element.style.transform = "translate(" + x.toFixed(2) + "px," + y.toFixed(2) + "px)";
      }, { passive: true });
      var resetMagnet = function () {
        element.style.transform = "";
      };
      element.addEventListener("pointerleave", resetMagnet);
      element.addEventListener("pointercancel", resetMagnet);
    });
  }

  // 证书灯箱：原生 dialog，支持遮罩点击与 Escape 关闭。
  var certThumb = document.querySelector(".cert-trigger");
  var certLightbox = document.getElementById("cert-lightbox");
  var lightboxClose = certLightbox ? certLightbox.querySelector(".lightbox-close") : null;

  if (certThumb && certLightbox && lightboxClose && typeof certLightbox.showModal === "function") {
    var certThumbImg = certThumb.querySelector("img");
    var certBigImg = certLightbox.querySelector("img");
    var lightboxClosing = false;

    // FLIP：算出大图到缩略图的位移与缩放，让大图从缩略图的位置「展开」/「收回」。
    var canFlip = function () {
      return !reducedMotionQuery.matches && certThumbImg && certBigImg &&
        typeof certBigImg.animate === "function" && certBigImg.naturalWidth > 0;
    };
    var flipFrom = function () {
      var a = certThumbImg.getBoundingClientRect();
      var b = certBigImg.getBoundingClientRect();
      if (!b.width || !b.height) { return null; }
      return "translate(" + (a.left - b.left).toFixed(1) + "px," + (a.top - b.top).toFixed(1) + "px) scale(" +
        (a.width / b.width).toFixed(4) + "," + (a.height / b.height).toFixed(4) + ")";
    };

    var closeLightbox = function () {
      if (!certLightbox.open || lightboxClosing) { return; }
      var from = canFlip() ? flipFrom() : null;
      if (!from) { certLightbox.close(); return; }
      lightboxClosing = true;
      certLightbox.classList.add("is-closing");
      var anim = certBigImg.animate([
        { transform: "none" },
        { transform: from }
      ], { duration: 420, easing: "cubic-bezier(0.5, 0, 0.2, 1)" });
      var done = function () {
        lightboxClosing = false;
        certLightbox.classList.remove("is-closing");
        certLightbox.close();
      };
      anim.onfinish = done;
      anim.oncancel = done;
    };

    certThumb.addEventListener("click", function () {
      certLightbox.showModal();
      document.body.classList.add("lightbox-open");
      lightboxClose.focus();
      if (canFlip()) {
        var from = flipFrom();
        if (from) {
          certBigImg.animate([
            { transform: from },
            { transform: "none" }
          ], { duration: 620, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
        }
      }
    });

    lightboxClose.addEventListener("click", closeLightbox);

    // Escape 也走收回动画
    certLightbox.addEventListener("cancel", function (event) {
      if (canFlip()) {
        event.preventDefault();
        closeLightbox();
      }
    });

    certLightbox.addEventListener("click", function (event) {
      var rect = certLightbox.getBoundingClientRect();
      var isBackdrop = event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom;
      if (event.target === certLightbox || isBackdrop) {
        closeLightbox();
      }
    });

    certLightbox.addEventListener("close", function () {
      document.body.classList.remove("lightbox-open");
      certThumb.focus();
    });
  }

  /* ============================================================
     首屏作品卡片堆：便签式切换（作品区的说明联动）
     前卡被「抽出」到左下、再塞回最底层；后卡同时放大补位（CSS transition）。
     抽出动作用 Web Animations 做，z-index 在动画中途切换，
     这样前卡先从后卡上方离开，回来时已经在它下面。
     位置变换读自 .deck-stage 上的 CSS 变量 --deck-front / --deck-back，这里不写死。
     切换入口：点后卡、横向拖拽前卡、‹ › 按钮、作品区编号（含左右方向键）。
     ============================================================ */
  var deckStage = document.querySelector("[data-deck-stage]");
  var deckCards = deckStage ? Array.prototype.slice.call(deckStage.querySelectorAll(".deck-card")) : [];
  if (deckCards.length === 2) {
    var deckTabs = Array.prototype.slice.call(document.querySelectorAll(".deck-tab"));
    var deckPanels = Array.prototype.slice.call(document.querySelectorAll(".deck-panel"));
    var deckPrev = document.querySelector("[data-deck-prev]");
    var deckNext = document.querySelector("[data-deck-next]");
    var deckIndexEl = document.querySelector("[data-deck-index]");
    var deckTitleEl = document.querySelector("[data-deck-title]");
    var deckCurrent = 0;
    var deckBusy = false;
    root.classList.add("deck-live");

    var renderDeck = function () {
      deckCards.forEach(function (card, i) {
        var isFront = i === deckCurrent;
        var video = card.querySelector("video");
        card.setAttribute("data-pos", isFront ? "0" : "1");
        // 后卡只是一枚「翻页把手」：不显示播放条，对读屏与键盘隐藏
        if (isFront) {
          card.removeAttribute("aria-hidden");
          if (video) { video.setAttribute("controls", ""); video.removeAttribute("tabindex"); }
        } else {
          card.setAttribute("aria-hidden", "true");
          if (video) { video.removeAttribute("controls"); video.setAttribute("tabindex", "-1"); }
        }
      });
      deckTabs.forEach(function (tab, i) {
        var on = i === deckCurrent;
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.tabIndex = on ? 0 : -1;
      });
      deckPanels.forEach(function (panel, i) {
        var on = i === deckCurrent;
        panel.classList.toggle("is-active", on);
        if (on) { panel.removeAttribute("aria-hidden"); } else { panel.setAttribute("aria-hidden", "true"); }
      });
      if (deckIndexEl) { deckIndexEl.textContent = "0" + (deckCurrent + 1); }
      if (deckTitleEl) { deckTitleEl.textContent = deckCards[deckCurrent].getAttribute("data-title") || ""; }
    };

    var goDeck = function (next, startTransform) {
      if (next === deckCurrent || deckBusy) { return; }
      var outgoing = deckCards[deckCurrent];
      var outVideo = outgoing.querySelector("video");
      if (outVideo && !outVideo.paused) { outVideo.pause(); }
      var from = startTransform || window.getComputedStyle(outgoing).transform;
      var backTransform = window.getComputedStyle(deckStage).getPropertyValue("--deck-back").trim();

      deckCurrent = next;
      renderDeck();
      outgoing.classList.remove("is-dragging");
      outgoing.style.transform = "";

      if (reducedMotionQuery.matches || typeof outgoing.animate !== "function" || !backTransform) { return; }
      deckBusy = true;
      var pulled = "translate(-56%, 9%) rotate(-11deg) scale(0.95)";
      var anim = outgoing.animate([
        { transform: from, zIndex: 3, offset: 0, easing: "cubic-bezier(0.3, 0, 0.2, 1)" },
        { transform: pulled, zIndex: 3, offset: 0.44 },
        { transform: pulled, zIndex: 0, offset: 0.45, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
        { transform: backTransform, zIndex: 0, offset: 1 }
      ], { duration: 960 });
      var release = function () { deckBusy = false; };
      anim.onfinish = release;
      anim.oncancel = release;
    };
    var stepDeck = function (delta) {
      goDeck((deckCurrent + delta + deckCards.length) % deckCards.length);
    };

    deckCards.forEach(function (card, i) {
      card.addEventListener("click", function () {
        if (card.getAttribute("data-pos") === "1") { goDeck(i); }
      });
    });
    if (deckPrev) { deckPrev.addEventListener("click", function () { stepDeck(-1); }); }
    if (deckNext) { deckNext.addEventListener("click", function () { stepDeck(1); }); }

    deckTabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { goDeck(i); });
      tab.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") { return; }
        event.preventDefault();
        var next = (i + (event.key === "ArrowRight" ? 1 : -1) + deckTabs.length) % deckTabs.length;
        goDeck(next);
        deckTabs[next].focus();
      });
    });

    // 左右拖拽前卡：横向超过 70px 松手即切换，否则弹回。
    // 纵向手势交给页面滚动（touch-action: pan-y），视频底部播放条区域不参与拖拽。
    var drag = null;
    deckStage.addEventListener("pointerdown", function (event) {
      if (deckBusy || (event.pointerType === "mouse" && event.button !== 0)) { return; }
      var card = event.target.closest ? event.target.closest(".deck-card") : null;
      if (!card || card.getAttribute("data-pos") !== "0") { return; }
      var video = card.querySelector("video");
      if (video && event.target === video) {
        var vr = video.getBoundingClientRect();
        if (event.clientY > vr.bottom - 64) { return; }
      }
      drag = { id: event.pointerId, card: card, x: event.clientX, y: event.clientY, dx: 0, active: false };
    });
    deckStage.addEventListener("pointermove", function (event) {
      if (!drag || event.pointerId !== drag.id) { return; }
      var dx = event.clientX - drag.x;
      var dy = event.clientY - drag.y;
      if (!drag.active) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) { return; }
        drag.active = true;
        drag.card.classList.add("is-dragging");
        try { deckStage.setPointerCapture(event.pointerId); } catch (error) {}
      }
      drag.dx = dx;
      var front = window.getComputedStyle(deckStage).getPropertyValue("--deck-front").trim() || "none";
      drag.card.style.transform = "translate(" + dx.toFixed(1) + "px," + (Math.abs(dx) * 0.06).toFixed(1) + "px) rotate(" + (dx * 0.045).toFixed(2) + "deg) " + front;
    });
    var endDrag = function (event) {
      if (!drag || event.pointerId !== drag.id) { return; }
      var d = drag;
      drag = null;
      if (!d.active) { return; }
      // 拖过之后吞掉随之而来的 click，避免误触播放 / 误切换
      var swallow = function (e) { e.stopPropagation(); e.preventDefault(); };
      window.addEventListener("click", swallow, { capture: true, once: true });
      window.setTimeout(function () { window.removeEventListener("click", swallow, { capture: true }); }, 0);
      if (event.type === "pointerup" && Math.abs(d.dx) > 70) {
        goDeck((deckCurrent + 1) % deckCards.length, d.card.style.transform);
      } else {
        d.card.classList.remove("is-dragging");
        d.card.style.transform = "";
      }
    };
    deckStage.addEventListener("pointerup", endDrag);
    deckStage.addEventListener("pointercancel", endDrag);

    // 「回到首屏观看」：滚回顶部后，前卡亮一圈朱红描边，指明该看哪里。
    var deckWatch = document.querySelector(".deck-watch");
    if (deckWatch) {
      deckWatch.addEventListener("click", function () {
        var cue = function () {
          var front = deckCards[deckCurrent];
          front.classList.remove("is-cued");
          void front.offsetWidth; // 重启动画
          front.classList.add("is-cued");
          front.addEventListener("animationend", function () { front.classList.remove("is-cued"); }, { once: true });
        };
        if (reducedMotionQuery.matches) { cue(); return; }
        if ("onscrollend" in window) {
          var fired = false;
          var once = function () {
            if (fired) { return; }
            fired = true;
            window.clearTimeout(timer);
            window.removeEventListener("scrollend", once);
            cue();
          };
          var timer = window.setTimeout(once, 1600); // 兜底：已在顶部时不会触发 scrollend
          window.addEventListener("scrollend", once);
        } else {
          window.setTimeout(cue, 800);
        }
      });
    }

    renderDeck();
  }

  // 打印入口：页脚按钮 → 系统打印对话框，样式见 styles.css 的「打样单」一节。
  var printButton = document.querySelector("[data-print]");
  if (printButton && typeof window.print === "function") {
    printButton.hidden = false;
    printButton.addEventListener("click", function () { window.print(); });
  }

  // #top 是吸顶导航条本身：它始终「在视口里」，浏览器原生锚点跳转只会挪几十像素。
  // 所以回顶部的链接一律显式滚到 0（平滑与否跟随 reduced-motion）。
  document.querySelectorAll('a[href="#top"]').forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: reducedMotionQuery.matches ? "auto" : "smooth" });
      if (window.history && typeof window.history.replaceState === "function") {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    });
  });

  /* ============================================================
     版房打样（halftone proof）
     原理：把「陈鹏羽」三个字按真实字号画进一张离屏画布，读出每个像素的墨量，
     再按 8px 的网目（cell）采样 —— 每个 cell 里取平均墨量，映射成一个墨点，
     半径正比于墨量。于是三个大字变成一张由大小不一的网点组成的版。
     互动只有一个：光标所在位置附近的网目被「放大」—— 网点变大、变实，
     像放大镜落在打样纸上；离光标越远，网点越细、越稀。
     静止时（无指针 / 指针离开）整张版是均匀的细网点，像一张印好的报纸。

     为什么是它：网点是印刷的语言本身，不是贴在页面上的特效；
     而「放大镜看打样」是设计师真正会做的一件事。

     性能：字形只在尺寸变化时栅格化一次，缓存成墨量数组；
     每帧只做 cell 采样 + 画几百个圆点，静止时循环完全停掉。
     画布在首帧绘制之前就挂上（脚本是 defer 的，此时布局已定、还没画），
     所以不会产生布局偏移。
     只在允许动效时创建画布；无 JS 一律不显示整块。
      触屏（pointer: coarse）走另一条路：整块照常显示，红点由 touch 事件驱动 ——
      手指按住期间红点常驻并跟着手指走，抬手才消失；纵向滑动完全交给浏览器，
      页面照常滚动（详见下方 touch 段）。
     ============================================================ */
  var proof = document.querySelector("[data-proof]");

  if (proof && !reducedMotionQuery.matches) {
    var proofCanvas = null;
    var proofCtx = null;
    var proofSheet = proof.querySelector(".proof-sheet");
    // 姓名取自 h1 的 aria-label：这块区域自己不放任何文本节点，字数守恒
    var heroTitle = document.getElementById("hero-title");
    var proofText = heroTitle ? (heroTitle.getAttribute("aria-label") || "") : "";

    var CELL = 6;                              // 网目：6px 一个点（dpr=1 时）
    // 触屏网目。实测（375 宽 / dpr2，strokeIoU + 溢出率 + 糊洞率三项一起看）：
    //   cell8 fit.90 floor.42 → 0.908 / 9.1% / 13.5%（旧值）
    //   cell6 fit.96 floor.34 → 0.947 / 5.2% / 10.6%（现值，三项全胜）
    // 网点数 454 → 819，仍远低于桌面的 2313，单帧耗时可忽略。
    var CELL_TOUCH = 6;
    var cols = 0;
    var rows = 0;
    var cellPx = CELL;                         // 设备像素下的 cell 尺寸
    var cellInk = null;                        // Float32Array：每个 cell 的墨量 0..1
    var dpr = 1;
    var sheetW = 0;
    var sheetH = 0;

    // 指针：target 是真实位置，cur 是带阻尼的跟随值
    var ptrX = 0, ptrY = 0;
    var curX = 0, curY = 0;
    var ptrActive = false;
    var ptrMix = 0;                            // 0 = 全版均匀细网，1 = 放大镜完全生效
    var touchHeld = false;                     // 触屏：手指正按在这块上（红点常驻期）
    var touchClientX = 0, touchClientY = 0;   // 触屏：最后一次 touch 事件的视口坐标
    var touchTracked = false;                  // 触屏：是否已经有过一次 touch 坐标
    var rafId = null;

    var inkRGB = "25,25,22";
    var accentRGB = "178,58,42";
    var paperRGB = "rgba(242,239,232,1)";    // 触屏挖空红点用：纸色，主题切换时跟着换

    var readVar = function (name, fallback) {
      var v = getComputedStyle(root).getPropertyValue(name).trim();
      return v || fallback;
    };

    /* 把三个字栅格化进离屏画布，再压成「每个 cell 一个墨量」的数组。
       只在尺寸 / 字体就绪时跑一次，所以这里可以放心做重活。 */
    var rasterize = function () {
      var rect = proofSheet.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      sheetW = Math.round(rect.width * dpr);
      sheetH = Math.round(rect.height * dpr);
      if (!sheetW || !sheetH) { return false; }

      if (!proofCanvas) { return false; }
      proofCanvas.width = sheetW;
      proofCanvas.height = sheetH;

      cellPx = Math.round((touchMode ? CELL_TOUCH : CELL) * dpr);
      cols = Math.ceil(sheetW / cellPx);
      rows = Math.ceil(sheetH / cellPx);

      // 字号按版宽定：与首屏 h1 同一套连续比例，视觉上是「同一行字换了一种印法」
      var fontSize = Math.max(56 * dpr, Math.min(sheetW * 0.34, sheetH * 0.56));
      var weight = "900";
      var family = getComputedStyle(root).getPropertyValue("--serif").trim() ||
        '"Noto Serif SC", serif';
      var spacing = fontSize * 0.02;
      var text = proofText;

      var off = document.createElement("canvas");
      off.width = sheetW;
      off.height = sheetH;
      var octx = off.getContext("2d", { willReadFrequently: true });
      octx.font = weight + " " + fontSize + "px " + family;
      octx.textBaseline = "alphabetic";
      octx.fillStyle = "#000";

      // 逐字排版：与 DOM 的 inline-block + letter-spacing 排法一致
      var total = 0;
      var widths = [];
      var measure = function () {
        widths = [];
        total = 0;
        for (var i = 0; i < text.length; i++) {
          var w = octx.measureText(text[i]).width;
          widths.push(w);
          total += w + (i < text.length - 1 ? spacing : 0);
        }
      };
      measure();

      // 窄版（手机竖屏）上三个字的总宽会超过版宽，字会被裁掉两头。
      // 这里按实测总宽等比缩回，版面上留一点纸边。
      // 桌面上 min(sheetW*0.34, sheetH*0.56) 已经让总宽只占版宽的一半，这条不会生效。
      //
      // 触屏：版宽是字号的唯一约束（375 宽下 min(sheetW*0.34, sheetH*0.56) 算出的 127px
      // 会被这条等比缩回到 111px）—— 也就是说手机上真正决定字号的是 fitW，不是上面那行。
      // 实测把 0.90 放到 0.96（纸边 18.8px → 7.5px）后，字号 111 → 118px，
      // 笔画尺度还原度 strokeIoU 0.908 → 0.947，网点溢出率 9.1% → 5.2%。
      // 桌面分支保持 0.9 不动。
      var fitW = sheetW * (touchMode ? 0.96 : 0.9);
      if (total > fitW) {
        fontSize = fontSize * (fitW / total);
        spacing = fontSize * 0.02;
        octx.font = weight + " " + fontSize + "px " + family;
        measure();
      }

      var x = (sheetW - total) / 2;
      // 垂直方向对齐 DOM 里的第一行字：字框高 = font-size，行高 = 1
      var baseline = (sheetH / 2) + fontSize * 0.35;
      for (var j = 0; j < text.length; j++) {
        octx.fillText(text[j], x, baseline);
        x += widths[j] + spacing;
      }

      // 读像素 → 按 cell 求平均墨量
      var data = octx.getImageData(0, 0, sheetW, sheetH).data;
      var next = new Float32Array(cols * rows);
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var sum = 0;
          var n = 0;
          var y0 = r * cellPx;
          var x0 = c * cellPx;
          for (var yy = y0; yy < y0 + cellPx && yy < sheetH; yy++) {
            var rowOff = yy * sheetW * 4;
            for (var xx = x0; xx < x0 + cellPx && xx < sheetW; xx++) {
              sum += data[rowOff + xx * 4 + 3];
              n++;
            }
          }
          next[r * cols + c] = n ? sum / (n * 255) : 0;
        }
      }
      cellInk = next;
      return true;
    };

    var drawProof = function () {
      if (!proofCtx || !cellInk) { return; }
      proofCtx.clearRect(0, 0, sheetW, sheetH);

      var half = cellPx / 2;
      var maxR = half * 0.98;
      // 放大镜半径：按版宽取，约 1/9 张版 —— 能盖住一个字的局部，又不至于糊掉半张版
      var lensR = Math.max(cellPx * 6, sheetW * (touchMode ? 0.17 : 0.11));
      var lensR2 = lensR * lensR;
      // 墨量下限提到循环外：这是每帧每个点都要用的常量
      var inkFloor = touchMode ? 0.34 : 0.42;
      var inkSpan = 1 - inkFloor;

      for (var r = 0; r < rows; r++) {
        var cy = r * cellPx + half;
        for (var c = 0; c < cols; c++) {
          var ink = cellInk[r * cols + c];
          if (ink < 0.02) { continue; }        // 空白处不画点，保持纸面干净

          var cx = c * cellPx + half;

          // 这个 cell 落在放大镜里的程度 0..1（平方衰减，边缘柔和）
          var mix = 0;
          if (ptrMix > 0.001) {
            var dx = cx - curX;
            var dy = cy - curY;
            var d2 = dx * dx + dy * dy;
            if (d2 < lensR2) {
              var f = 1 - d2 / lensR2;
              mix = f * f * ptrMix;
            }
          }

          // 静止态：网点大小由墨量决定，整张版是一张细密的网。
          // 墨量给一条下限（桌面 0.42），让横画这种细笔画也有点可读 —— 半调的前提是「读得出字」。
          // 触屏下限更低（0.34）：手机上横画本来就细，下限太高会把笔画之间的空隙糊死
          // （实测糊洞率 13.5% → 10.6%，溢出率 9.1% → 5.2%）。桌面保持 0.42。
          var radius = maxR * (inkFloor + inkSpan * Math.sqrt(ink)) * (0.86 + 0.14 * mix);
          var alpha = 0.86 + 0.14 * mix;

          // 放大镜核心区换成朱红：像套色时红版单独落在这一块。
          // 阈值卡在 mix 最高的那一小圈（约 lensR 的 1/3），保持「一小块红版」而不是糊成一片。
          var useAccent = mix > 0.62;
          proofCtx.fillStyle = useAccent
            ? "rgba(" + accentRGB + ",1)"
            : "rgba(" + inkRGB + "," + alpha.toFixed(3) + ")";

          proofCtx.beginPath();
          proofCtx.arc(cx, cy, radius, 0, Math.PI * 2);
          proofCtx.fill();
        }
      }

      // 触屏常驻期：放大镜中心画一枚真正的红点。
      // 红点要跟着手指走，光靠「一圈网点染红」在滑动时读不出确切位置 ——
      // 手指压在上面时，读者需要知道「红点就在我指尖下」。
      //
      // 画法守半调语言，也守打样纸的语言：先用纸色把中心那个 cell 挖空（像套色时
      // 这一格没上墨），再在正中落一枚朱红实心点，外加一圈极细的朱红套准环
      // —— 页面左下角已经有一枚同样的套准十字，两处呼应。
      // 不挖空的话红点会和周围染红的网点糊成一片，实测看不出「一个点」。
      // 只在触屏 + 手指按住时画；桌面分支完全不进这里。
      if (touchHeld) {
        var knockR = cellPx * 1.55;          // 挖空半径：约 1.5 个 cell，红点周围留一圈纸
        var dotR = Math.max(maxR, cellPx * 0.6);
        proofCtx.fillStyle = paperRGB;
        proofCtx.beginPath();
        proofCtx.arc(curX, curY, knockR, 0, Math.PI * 2);
        proofCtx.fill();

        proofCtx.fillStyle = "rgba(" + accentRGB + ",1)";
        proofCtx.beginPath();
        proofCtx.arc(curX, curY, dotR, 0, Math.PI * 2);
        proofCtx.fill();

        proofCtx.lineWidth = Math.max(1, cellPx * 0.13);
        proofCtx.strokeStyle = "rgba(" + accentRGB + ",0.6)";
        proofCtx.beginPath();
        proofCtx.arc(curX, curY, knockR, 0, Math.PI * 2);
        proofCtx.stroke();
      }
    };

    var tick = function () {
      rafId = null;
      if (!proofCtx || !cellInk) { return; }

      // 阻尼跟随：指针位置与放大镜强度都走指数平滑
      var k = 0.16;
      curX += (ptrX - curX) * k;
      curY += (ptrY - curY) * k;
      var targetMix = ptrActive ? 1 : 0;
      ptrMix += (targetMix - ptrMix) * 0.09;

      // 触屏：手指按住期间红点必须跟手 —— 位置一步到位（k=1），强度直接顶满并保持。
      // 桌面分支一个字符都不动：k=0.16、mix 步进 0.09、settled 判据全部原样。
      if (touchHeld) {
        // 每帧用最新的视口坐标重新换算：动量滚动 / 惯性回弹期间手指相对页面不动，
        // 浏览器却会继续改 scrollY —— 只在 touchmove 里换算的话，
        // 红点会停在旧位置，离手指越来越远。rAF 在常驻期一直跑，所以这里每帧都能修正。
        if (touchTracked) {
          var liveRect = proofCanvas.getBoundingClientRect();
          ptrX = (touchClientX - liveRect.left) * dpr;
          ptrY = (touchClientY - liveRect.top) * dpr;
        }
        curX = ptrX;
        curY = ptrY;
        ptrMix = 1;
      }

      drawProof();

      // 指针已离开且放大镜完全收回 → 停掉循环，静止时零开销
      var settled = !ptrActive && ptrMix < 0.004 &&
        Math.abs(ptrX - curX) < 0.5 && Math.abs(ptrY - curY) < 0.5;
      if (!settled) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ptrMix = 0;
        drawProof();
      }
    };

    var schedule = function () {
      if (!rafId) { rafId = window.requestAnimationFrame(tick); }
    };

    // 纸色：读整块的背景色。必须等 .is-live 挂上之后才读 ——
    // 挂之前 .proof 是 display:none，background 拿不到，getComputedStyle 会返回
    // "rgba(0, 0, 0, 0)"；这个字符串是 truthy 的，`||` 兜底接不住，
    // 挖空红点就会变成「用全透明色盖一遍」= 什么都没发生。
    var readPaper = function () {
      var bg = window.getComputedStyle(proof).backgroundColor;
      // 全透明 / 无效值一律退回 --paper 变量
      if (!bg || bg === "transparent" || /rgba\(\s*0,\s*0,\s*0,\s*0\s*\)/.test(bg)) {
        var v = readVar("--paper", "#f2efe8").trim();
        return v.charAt(0) === "#" ? hexToRgb(v) : ("rgba(" + v.replace(/\s+/g, "") + ",1)");
      }
      return bg;
    };

    var hexToRgb = function (hex) {
      var h = hex.replace("#", "");
      if (h.length === 3) { h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; }
      var n = parseInt(h, 16);
      if (isNaN(n)) { return "rgba(242,239,232,1)"; }
      return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + ",1)";
    };

    var mount = function () {
      if (proofCanvas) { return; }
      if (!proofText) { return; }
      inkRGB = readVar("--proof-ink", "25,25,22").replace(/\s+/g, "");
      accentRGB = readVar("--proof-accent", "178,58,42").replace(/\s+/g, "");

      proofCanvas = document.createElement("canvas");
      proofCanvas.className = "proof-canvas";
      proofCanvas.setAttribute("aria-hidden", "true");
      proofSheet.appendChild(proofCanvas);
      proofCtx = proofCanvas.getContext("2d");
      // 先显示再量尺寸：canvas 需要一个非零的布局盒才能栅格化
      proof.classList.add("is-live");
      // is-live 之后才有背景色，这时才读纸色
      paperRGB = readPaper();

      if (!rasterize()) { return; }
      // 初始：整版均匀细网点
      curX = sheetW / 2;
      curY = sheetH / 2;
      ptrX = curX;
      ptrY = curY;
      drawProof();
    };

    // 指针能力：精细指针（鼠标 / 触控板）走放大镜；触屏走 tap。
    // 两者互斥 —— 触摸屏笔记本的主指针仍是鼠标，按桌面行为走。
    var finePointer = window.matchMedia("(pointer: fine)").matches &&
      window.matchMedia("(hover: hover)").matches;
    var touchMode = !finePointer && window.matchMedia("(pointer: coarse)").matches;

    if (finePointer) {
      // 脚本是 defer 的：此刻布局已定、首帧尚未绘制。
      // 在这里挂画布并显示整块，读者看到的第一帧就已经包含这块区域 —— 没有布局偏移。
      mount();

      // 触屏 / 手写笔一律不驱动放大镜（pointerType 为 touch 或 pen 时返回）
      var isMouse = function (event) {
        return event.pointerType !== "touch" && event.pointerType !== "pen";
      };

      proof.addEventListener("pointerenter", function (event) {
        if (!isMouse(event)) { return; }
        mount();
        if (!proofCanvas) { return; }
        var rect = proofCanvas.getBoundingClientRect();
        ptrX = (event.clientX - rect.left) * dpr;
        ptrY = (event.clientY - rect.top) * dpr;
        ptrActive = true;
        schedule();
      }, { passive: true });

      proof.addEventListener("pointermove", function (event) {
        if (!isMouse(event)) { return; }
        if (!proofCanvas) { mount(); }
        if (!proofCanvas) { return; }
        var rect = proofCanvas.getBoundingClientRect();
        ptrX = (event.clientX - rect.left) * dpr;
        ptrY = (event.clientY - rect.top) * dpr;
        ptrActive = true;
        schedule();
      }, { passive: true });

      proof.addEventListener("pointerleave", function (event) {
        // 手指抬起时浏览器也会为 touch 派发 pointerleave：不能让它把轻点的保持期掐掉
        if (!isMouse(event)) { return; }
        ptrActive = false;
        schedule();
      }, { passive: true });
    } else if (touchMode) {
      // 触屏：整块照常显示，红点由 touch 事件驱动（见下方 touch 段）。
      mount();
    }

    // 红点常驻 + 跟手：只走 touch 事件。
    //
    // 为什么不是 pointer：实测（Chrome，CDP 真实触摸，has_touch + is_mobile）
    // 纵向滑动 13 次 touchmove 全部送达，而 pointermove 只到第 3 次就收到 pointercancel ——
    // 浏览器一旦判定这是滚动，就把 pointer 流掐掉交给合成器。
    // touchstart / touchmove / touchend 是语义事件，滚动接管后照常派发，
    // 所以「手指按住期间红点一直在、并且跟着走」只能靠 touch 事件。
    //
    // 全部 passive: true，绝不 preventDefault：手势不抢，页面照常滚动。
    // touch-action 保持 pan-y pinch-zoom（CSS 侧不动）。
    if (touchMode) {
      // 每次都重新取 rect：滚动会改变画布在视口里的位置，
      // 用上一次的 rect 换算会让红点与手指的偏差随滚动距离线性放大。
      var trackAt = function (clientX, clientY) {
        if (!proofCanvas) { mount(); }
        if (!proofCanvas) { return false; }
        touchClientX = clientX;
        touchClientY = clientY;
        touchTracked = true;
        var rect = proofCanvas.getBoundingClientRect();
        ptrX = (clientX - rect.left) * dpr;
        ptrY = (clientY - rect.top) * dpr;
        // 触屏没有「移过来」的过程：位置直接落在触点上（k=1），强度由 tick 直接顶满。
        // 否则网点会从版心一路滑过来，像放大镜被甩过去。
        curX = ptrX;
        curY = ptrY;
        ptrActive = true;
        touchHeld = true;
        schedule();
        return true;
      };

      var release = function () {
        if (!touchHeld && !ptrActive) { return; }
        touchHeld = false;
        touchTracked = false;
        ptrActive = false;                     // 之后由 tick 把强度收回 0，循环自己停掉
        schedule();
      };

      proof.addEventListener("touchstart", function (event) {
        // 第二根手指落下（双指缩放）：整次手势不驱动红点
        if (event.touches.length !== 1) { release(); return; }
        var t = event.touches[0];
        trackAt(t.clientX, t.clientY);
      }, { passive: true });

      proof.addEventListener("touchmove", function (event) {
        if (!touchHeld || event.touches.length !== 1) { return; }
        var t = event.touches[0];
        trackAt(t.clientX, t.clientY);
      }, { passive: true });

      // 抬手 / 手势被系统接管：红点消失
      proof.addEventListener("touchend", release, { passive: true });
      proof.addEventListener("touchcancel", release, { passive: true });
    }

    // 触屏笔记本 / 带触控板的平板：主指针仍是鼠标（pointer: fine），走的是放大镜分支。
    // 那类设备上用手指点一下同样应该亮 —— 这里用 pointer 事件补一条「按下即亮、抬手即灭」的路径，
    // 与 touch 段互不干扰（touchMode 为 false 时才装）。
    if (!touchMode) {
      var isTouchPointer = function (event) {
        return event.pointerType === "touch" || event.pointerType === "pen";
      };

      proof.addEventListener("pointerdown", function (event) {
        if (!isTouchPointer(event)) { return; }
        if (!proofCanvas) { mount(); }
        if (!proofCanvas) { return; }
        touchClientX = event.clientX;
        touchClientY = event.clientY;
        touchTracked = true;
        var rect = proofCanvas.getBoundingClientRect();
        ptrX = (event.clientX - rect.left) * dpr;
        ptrY = (event.clientY - rect.top) * dpr;
        curX = ptrX;
        curY = ptrY;
        ptrActive = true;
        touchHeld = true;
        schedule();
      }, { passive: true });

      var releasePointer = function (event) {
        if (!isTouchPointer(event)) { return; }
        if (!touchHeld) { return; }
        touchHeld = false;
        touchTracked = false;
        ptrActive = false;
        schedule();
      };
      proof.addEventListener("pointerup", releasePointer, { passive: true });
      proof.addEventListener("pointercancel", releasePointer, { passive: true });
      proof.addEventListener("pointerleave", releasePointer, { passive: true });
    }

    // 尺寸变化：重新栅格化字形（只在停下后跑一次）
    var resizeTimer = null;
    window.addEventListener("resize", function () {
      if (!proofCanvas) { return; }
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        if (rasterize()) { schedule(); }
      }, 160);
    }, { passive: true });

    // 字体晚到（首屏大字用了 900 字重，字体就绪可能晚于脚本）：
    // 就绪后重栅格化一次，保证网点是按真实字形画的。
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === "function") {
      document.fonts.ready.then(function () {
        if (proofCanvas && rasterize()) { schedule(); }
      }).catch(function () {});
    }

    // 主题切换：换一套墨色 / 朱红 / 纸色
    var darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
    var onScheme = function () {
      if (!proofCanvas) { return; }
      inkRGB = readVar("--proof-ink", "25,25,22").replace(/\s+/g, "");
      accentRGB = readVar("--proof-accent", "178,58,42").replace(/\s+/g, "");
      paperRGB = readPaper();
      drawProof();
    };
    if (typeof darkQuery.addEventListener === "function") {
      darkQuery.addEventListener("change", onScheme);
    } else if (typeof darkQuery.addListener === "function") {
      darkQuery.addListener(onScheme);
    }
  }
})();

