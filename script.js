/* 全站仅使用原生 JavaScript，无第三方依赖。 */
(function () {
  "use strict";

  var root = document.documentElement;
  var menuToggle = document.querySelector(".menu-toggle");
  var navLinks = document.querySelector(".nav-links");
  var mobileQuery = window.matchMedia("(max-width: 640px)");
  var reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var siteHeader = document.querySelector(".site-header");

  // 首屏保持通透，开始滚动后再提供轻量毛玻璃与阴影层次。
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

  // JS 正常运行后才启用汉堡菜单；无 JS 时导航链接始终可见。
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
      var isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      setMenuState(!isOpen);
    });

    // 点击任意导航锚点后收起菜单，不阻止浏览器正常跳转。
    navLinks.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        setMenuState(false);
      }
    });

    // 点击菜单外部或按 Escape 也能关闭，方便手机与键盘操作。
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

  // ---------- 根据滚动位置高亮当前板块 ----------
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
      var header = document.querySelector(".site-header");
      var headerHeight = header ? header.offsetHeight : 0;
      var readingLine = window.scrollY + headerHeight + window.innerHeight * 0.28;
      var currentId = "";

      // 取阅读线之前最后一个板块；Hero 区域不高亮任何导航项。
      trackedSections.forEach(function (item) {
        if (item.element.offsetTop <= readingLine) {
          currentId = item.id;
        }
      });

      // 到达页面底部时，确保“联系”保持高亮。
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

  // ---------- 滚动淡入：默认内容可见，JS 与浏览器支持后再增强 ----------
  var revealItems = document.querySelectorAll(
    ".section-heading, .about-list li, .project-card, .work-card, .skill-group, .contact-inner > *"
  );

  var revealCompleteTimers = new WeakMap();
  var markRevealComplete = function (item) {
    item.classList.add("reveal-complete");
    var timer = revealCompleteTimers.get(item);
    if (timer) {
      window.clearTimeout(timer);
      revealCompleteTimers.delete(item);
    }
  };

  var showAllItems = function () {
    revealItems.forEach(function (item) {
      item.classList.add("is-visible");
      markRevealComplete(item);
    });
  };

  var revealItem = function (item) {
    item.classList.add("is-visible");
    var timer = window.setTimeout(function () {
      markRevealComplete(item);
    }, 1100);
    revealCompleteTimers.set(item, timer);
  };

  if ("IntersectionObserver" in window && !reducedMotionQuery.matches) {
    var revealObserver;

    // 兜底必须先于观察器初始化：即使观察器失效或后续代码报错，内容也会显示。
    window.setTimeout(showAllItems, 1500);

    try {
      revealObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            revealItem(entry.target);
            observer.unobserve(entry.target);
          }
        });
      }, {
        threshold: 0.08,
        rootMargin: "0px 0px -6% 0px"
      });

      // 先登记观察器再加样式类，避免 JS 出错时内容被永久隐藏。
      revealItems.forEach(function (item) {
        revealObserver.observe(item);
      });
      root.classList.add("motion-ready");

      // 首屏内已有内容无需等待滚动，避免加载时短暂空白。
      revealItems.forEach(function (item) {
        if (item.getBoundingClientRect().top < window.innerHeight * 0.94) {
          revealItem(item);
          revealObserver.unobserve(item);
        }
      });

      // 用户运行期间切换为“减少动态效果”时，立即展示全部内容。
      var handleMotionPreference = function (event) {
        if (event.matches) {
          revealObserver.disconnect();
          root.classList.remove("motion-ready");
          showAllItems();
        }
      };

      if (typeof reducedMotionQuery.addEventListener === "function") {
        reducedMotionQuery.addEventListener("change", handleMotionPreference);
      } else {
        reducedMotionQuery.addListener(handleMotionPreference);
      }
    } catch (error) {
      // 初始化失败时不启用隐藏样式，并立即恢复所有内容。
      root.classList.remove("motion-ready");
      showAllItems();
    }
  } else {
    // 不支持 IntersectionObserver 或用户偏好减少动态效果时直接显示。
    showAllItems();
  }

  // ---------- 证书灯箱：原生 dialog，支持遮罩点击与 Escape 关闭 ----------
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

    // dialog 的点击坐标落在内容矩形之外时，实际点击的是遮罩区域。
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
