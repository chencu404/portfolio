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
})();
