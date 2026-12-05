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
    var closeLightbox = function () {
      if (certLightbox.open) {
        certLightbox.close();
      }
    };

    certThumb.addEventListener("click", function () {
      certLightbox.showModal();
      document.body.classList.add("lightbox-open");
      lightboxClose.focus();
    });

    lightboxClose.addEventListener("click", closeLightbox);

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
      触屏（pointer: coarse）走另一条路：整块照常显示，但只认「轻点」，
      手指滑动完全交给浏览器，页面照常滚动（详见下方 tap 段）。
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
    var CELL_TOUCH = 8;                        // 触屏：8px 一个点（点数少 44%，手机上少画几百个圆）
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
    var rafId = null;

    var inkRGB = "25,25,22";
    var accentRGB = "178,58,42";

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
      var fitW = sheetW * 0.9;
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
          // 墨量给一条下限（0.42），让横画这种细笔画也有点可读 —— 半调的前提是「读得出字」。
          var radius = maxR * (0.42 + 0.58 * Math.sqrt(ink)) * (0.86 + 0.14 * mix);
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
      // 触屏：整块照常显示，但只认「轻点」。
      mount();
    }

    // 轻点擦亮：只对 touch / pen 生效，鼠标走上面的放大镜，两条路互不干扰。
    // 触屏笔记本 / 带触控板的平板主指针仍是鼠标（pointer: fine），走的是放大镜分支 ——
    // 这里不按分支分家，所以那类设备上用手指点一下同样会亮。
    //
    // 实测结论（Chrome，CDP 真实触摸）：touch-action 只要不是 none，
    // 浏览器在手势起始就把纵向滑动交给合成器，pointermove 会被截断、
    // preventDefault() 完全挡不住滚动。所以不抢手势 —— 滑动一律留给页面，
    // 这里只在「按下 → 抬手且几乎没动」时点亮一次。
    {
      var TAP_SLOP = 10;                     // 起点到抬手点位移 < 10px 才算轻点
      var HOLD_MS = 520;                     // 擦亮后保持多久再自行收回
      var downId = null;                     // 正在按下的指针 id（-1 = 多指，放弃）
      var downX = 0;
      var downY = 0;
      var holdTimer = null;

      var isTouch = function (event) {
        return event.pointerType === "touch" || event.pointerType === "pen";
      };

      var lightAt = function (clientX, clientY) {
        if (!proofCanvas) { mount(); }
        if (!proofCanvas) { return; }
        var rect = proofCanvas.getBoundingClientRect();
        ptrX = (clientX - rect.left) * dpr;
        ptrY = (clientY - rect.top) * dpr;
        // 触屏没有「移过来」的过程：位置直接落在触点上，只让强度从 0 涨起来。
        // 否则网点会从版心一路滑过来，像放大镜被甩过去。
        curX = ptrX;
        curY = ptrY;
        ptrActive = true;
        if (holdTimer) { window.clearTimeout(holdTimer); }
        holdTimer = window.setTimeout(function () {
          holdTimer = null;
          ptrActive = false;                 // 之后由 tick 把强度收回 0，循环自己停掉
          schedule();
        }, HOLD_MS);
        schedule();
      };

      proof.addEventListener("pointerdown", function (event) {
        if (!isTouch(event)) { return; }
        // 第二根手指落下（双指缩放）：这一次不算轻点
        downId = downId === null ? event.pointerId : -1;
        downX = event.clientX;
        downY = event.clientY;
      }, { passive: true });

      proof.addEventListener("pointerup", function (event) {
        if (!isTouch(event)) { return; }
        var id = downId;
        downId = null;
        if (id !== event.pointerId) { return; }   // 多指 / 没按下过：放弃
        var dx = event.clientX - downX;
        var dy = event.clientY - downY;
        if (dx * dx + dy * dy < TAP_SLOP * TAP_SLOP) {
          lightAt(event.clientX, event.clientY);
        }
      }, { passive: true });

      // 浏览器接管手势（滚动 / 缩放）后不会再有 pointerup，只会来 pointercancel：
      // 把按下状态清掉，「按了没抬手」不会残留成一次轻点。
      proof.addEventListener("pointercancel", function () {
        downId = null;
      }, { passive: true });

      // 触屏笔记本上手指点完就离开这块区域：DOM 不会为 touch 派发 pointerleave，
      // 放大镜会一直停在最后一次触点。这里统一在指针离开 / 手势取消时收回。
      proof.addEventListener("pointerleave", function (event) {
        if (!isTouch(event)) { return; }
        downId = null;
      }, { passive: true });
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

    // 主题切换：换一套墨色 / 朱红
    var darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
    var onScheme = function () {
      if (!proofCanvas) { return; }
      inkRGB = readVar("--proof-ink", "25,25,22").replace(/\s+/g, "");
      accentRGB = readVar("--proof-accent", "178,58,42").replace(/\s+/g, "");
      drawProof();
    };
    if (typeof darkQuery.addEventListener === "function") {
      darkQuery.addEventListener("change", onScheme);
    } else if (typeof darkQuery.addListener === "function") {
      darkQuery.addListener(onScheme);
    }
  }
})();

