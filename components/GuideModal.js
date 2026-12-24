(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(root.Vue);
  } else {
    root.GuideModal = factory(root.Vue);
  }
})(typeof self !== 'undefined' ? self : this, function (Vue) {
  const { computed } = Vue || {};

  return {
    name: 'GuideModal',
    props: {
      visible: { type: Boolean, default: false },
      slides: { type: Array, default: () => [] },
      slideIndex: { type: Number, default: 0 }
    },
    emits: ['close', 'update:slideIndex', 'run-action'],
    setup(props, { emit }) {
      let touchStartX = 0;

      const currentSlide = computed(() => {
        const list = props.slides || [];
        return list[props.slideIndex] || list[0] || null;
      });

      function setIndex(idx) {
        const max = Math.max(0, (props.slides || []).length - 1);
        const clamped = Math.max(0, Math.min(max, idx));
        emit('update:slideIndex', clamped);
      }

      function onTouchStart(e) {
        if (e && e.touches && e.touches[0]) {
          touchStartX = e.touches[0].clientX;
        }
      }

      function onTouchEnd(e) {
        if (!e || !e.changedTouches || !e.changedTouches[0]) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) < 40) return;
        const len = (props.slides || []).length;
        if (dx < 0 && props.slideIndex < len - 1) {
          setIndex(props.slideIndex + 1);
        } else if (dx > 0 && props.slideIndex > 0) {
          setIndex(props.slideIndex - 1);
        }
      }

      return {
        currentSlide,
        setIndex,
        onTouchStart,
        onTouchEnd
      };
    },
    template: `
      <div v-if="visible" class="modal-backdrop" @click.self="$emit('close')">
        <div
          class="modal-box"
          style="max-width: 440px;"
          @touchstart.passive="onTouchStart"
          @touchend.passive="onTouchEnd"
        >
          <div class="modal-header" style="margin-bottom: 10px;">
            <div class="modal-title" style="display: flex; align-items: center; gap: 6px;">
              <app-icon name="book" :size="16"></app-icon>
              <span>使用指南</span>
              <span style="font-size: 11.5px; font-weight: 700; color: var(--text-muted); margin-left: 4px;">
                ({{ slideIndex + 1 }} / {{ slides.length }})
              </span>
            </div>
            <button class="btn-close" @click="$emit('close')">✕</button>
          </div>

          <div v-if="currentSlide">
            <div class="guide-img-frame">
              <img :src="currentSlide.img" :alt="currentSlide.title" />
            </div>

            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px;">
              <div style="font-size: 15.5px; font-weight: 800; color: var(--text-main);">
                {{ currentSlide.title }}
              </div>
              <button
                v-if="currentSlide.actionLabel"
                type="button"
                class="btn-sm"
                style="padding: 3px 9px; font-size: 11.5px; font-weight: 700; color: var(--primary); border-color: var(--primary); white-space: nowrap; flex-shrink: 0;"
                @click="$emit('run-action', currentSlide)"
              >
                {{ currentSlide.actionLabel }} ›
              </button>
            </div>

            <div style="font-size: 12.5px; color: var(--text-secondary); line-height: 1.6; min-height: 40px;">
              {{ currentSlide.desc }}
            </div>
          </div>

          <div class="guide-dots">
            <button
              v-for="(s, idx) in slides"
              :key="'gdot-' + idx"
              type="button"
              class="guide-dot"
              :class="{ active: slideIndex === idx }"
              :aria-label="'第 ' + (idx + 1) + ' 页'"
              @click="setIndex(idx)"
            ></button>
          </div>

          <div style="display: flex; gap: 10px;">
            <button
              type="button"
              class="btn-secondary"
              style="flex: 0.9; height: 44px; font-size: 14px; font-weight: 700; justify-content: center; border-radius: 12px;"
              @click="slideIndex > 0 ? setIndex(slideIndex - 1) : $emit('close')"
            >
              {{ slideIndex > 0 ? '上一步' : '跳过' }}
            </button>
            <button
              type="button"
              class="btn-primary"
              style="flex: 1.4; height: 44px; font-size: 14px; font-weight: 700; justify-content: center; border-radius: 12px;"
              @click="slideIndex < slides.length - 1 ? setIndex(slideIndex + 1) : $emit('close')"
            >
              {{ slideIndex < slides.length - 1 ? '下一步' : '立即开始记账' }}
            </button>
          </div>
        </div>
      </div>
    `
  };
});
