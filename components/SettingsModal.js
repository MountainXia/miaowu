(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(root.Vue);
  } else {
    root.SettingsModal = factory(root.Vue);
  }
})(typeof self !== "undefined" ? self : this, function (Vue) {
  const { ref, toRef } = Vue || {};

  return {
    name: "SettingsModal",
    props: {
      ctx: { type: Object, required: true }
    },
    setup(props) {
      const backupFileInputRef = ref(null);
      const csvFileInputRef = ref(null);
      const expandedHints = ref({});
      const expandedVersions = ref({});
      const managingTxTags = ref(false);
      const newSettingTagInput = ref('');
      const toggleHint = (k) => {
        expandedHints.value = { ...expandedHints.value, [k]: !expandedHints.value[k] };
      };
      const toggleVersion = (ver) => {
        expandedVersions.value = { ...expandedVersions.value, [ver]: !expandedVersions.value[ver] };
      };
      const handleAddSettingTag = () => {
        if (!bindings.addCustomTxTag) return;
        const created = bindings.addCustomTxTag(newSettingTagInput.value);
        if (created) newSettingTagInput.value = '';
      };
      const bindings = {
        backupFileInputRef,
        csvFileInputRef,
        expandedHints,
        expandedVersions,
        managingTxTags,
        newSettingTagInput,
        toggleHint,
        toggleVersion,
        handleAddSettingTag
      };
      for (const k of Object.keys(props.ctx || {})) {
        if (k === "backupFileInputRef" || k === "csvFileInputRef") continue;
        bindings[k] = typeof props.ctx[k] === "function" ? props.ctx[k] : toRef(props.ctx, k);
      }
      return bindings;
    },
    template: `
    <div v-if="showThemeModal" class="modal-backdrop" @click.self="showThemeModal = false">
      <div class="modal-box" style="max-width: 480px;">
        <div class="modal-header">
          <div class="modal-title" style="display: flex; align-items: center; gap: 8px;">
            <img v-if="getCategoryImg('粮仓应用设置')" :src="getCategoryImg('粮仓应用设置')" class="w-10 h-10 object-contain" style="width: 24px; height: 24px;" alt="粮仓应用设置" />
            <app-icon v-else name="settings" :size="18"></app-icon>
            <span>粮仓应用设置</span>
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <button
              type="button"
              class="btn-sm"
              style="height: 28px; padding: 0 10px; font-size: 12px; font-weight: 700; border-radius: 999px;"
              @click="openGuideModal(0)"
            >
              <app-icon name="book" :size="12" /> 指南
            </button>
            <button class="btn-close" @click="showThemeModal = false">✕</button>
          </div>
        </div>

        <!-- 粮仓应用设置模块切换导航 -->
        <div class="settings-nav-tabs">
          <button
            type="button"
            class="settings-nav-tab"
            :class="{ active: settingsTab === 'theme' }"
            @click="settingsTab = 'theme'"
          >
            <img v-if="getCategoryImg('主题设置')" :src="getCategoryImg('主题设置')" class="w-10 h-10 object-contain" alt="主题设置" />
            <app-icon v-else name="sparkles" :size="16" class="settings-tab-icon" />
            <span class="settings-tab-text">主题设置</span>
          </button>
          <button
            type="button"
            class="settings-nav-tab"
            :class="{ active: settingsTab === 'security' }"
            @click="settingsTab = 'security'"
          >
            <img v-if="getCategoryImg('暗号设置')" :src="getCategoryImg('暗号设置')" class="w-10 h-10 object-contain" alt="暗号设置" />
            <app-icon v-else name="lock" :size="16" class="settings-tab-icon" />
            <span class="settings-tab-text">暗号设置</span>
          </button>
          <button
            type="button"
            class="settings-nav-tab"
            :class="{ active: settingsTab === 'reset' }"
            @click="settingsTab = 'reset'"
          >
            <img v-if="getCategoryImg('重置设置')" :src="getCategoryImg('重置设置')" class="w-10 h-10 object-contain" alt="数据管理" />
            <app-icon v-else name="download" :size="16" class="settings-tab-icon" />
            <span class="settings-tab-text">数据管理</span>
          </button>
          <button
            type="button"
            class="settings-nav-tab"
            :class="{ active: settingsTab === 'market' }"
            @click="settingsTab = 'market'"
          >
            <img v-if="getCategoryImg('总览设置')" :src="getCategoryImg('总览设置')" class="w-10 h-10 object-contain" alt="功能设置" />
            <app-icon v-else name="settings" :size="16" class="settings-tab-icon" />
            <span class="settings-tab-text">功能设置</span>
          </button>
          <button
            type="button"
            class="settings-nav-tab"
            :class="{ active: settingsTab === 'version' }"
            @click="settingsTab = 'version'"
          >
            <img v-if="getCategoryImg('版本历史')" :src="getCategoryImg('版本历史')" class="w-10 h-10 object-contain" alt="版本历史" />
            <app-icon v-else name="book" :size="16" class="settings-tab-icon" />
            <span class="settings-tab-text">版本历史</span>
          </button>
        </div>

        <!-- 模块 1: 主题设置 -->
        <div v-if="settingsTab === 'theme'" class="settings-module-body">
          <div class="settings-module-header">
            <div class="settings-module-title" style="display: flex; align-items: center; gap: 6px;">
              <img v-if="getCategoryImg('主题设置')" :src="getCategoryImg('主题设置')" class="w-10 h-10 object-contain" style="width: 18px; height: 18px;" alt="主题设置" />
              <app-icon v-else name="sparkles" :size="16" style="color: var(--primary);" />
              <span>猫咪个性化视觉主题</span>
            </div>
            <div class="settings-module-desc">精选三套个性化视觉皮肤，全屏搭载专属插画壁纸与配色：</div>
          </div>

          <div class="theme-options-grid">
            <!-- 主题 1: 大橘为重 -->
            <div
              class="theme-card-option"
              :class="{ active: currentTheme === 'orange' }"
              @click="selectTheme('orange')"
            >
              <div class="theme-card-preview" style="background: url('assets/bg-orange.png') center bottom / cover no-repeat; border: 1.5px solid #fdba74;">
              </div>
              <div class="theme-card-info">
                <div class="theme-card-title">
                  大橘为重
                  <span class="theme-active-tag" v-if="currentTheme === 'orange'">当前使用</span>
                </div>
                <div class="theme-card-desc">温暖浅黄暖阳房间，地板上熟睡的小橘猫专属插画壁纸。</div>
              </div>
            </div>

            <!-- 主题 2: 小小神金 -->
            <div
              class="theme-card-option"
              :class="{ active: currentTheme === 'cow' }"
              @click="selectTheme('cow')"
            >
              <div class="theme-card-preview" style="background: url('assets/bg-cow.png') center bottom / cover no-repeat; border: 1.5px solid #cbd5e1;">
              </div>
              <div class="theme-card-info">
                <div class="theme-card-title">
                  小小神金
                  <span class="theme-active-tag" v-if="currentTheme === 'cow'">当前使用</span>
                </div>
                <div class="theme-card-desc">纯白治愈猫咪房间，地板上抱毛线球打滚的奶牛猫专属插画壁纸。</div>
              </div>
            </div>

            <!-- 主题 3: 我很成熟 -->
            <div
              class="theme-card-option"
              :class="{ active: currentTheme === 'business' }"
              @click="selectTheme('business')"
            >
              <div class="theme-card-preview" style="background: linear-gradient(135deg, #1e3a8a, #2563eb, #0f172a); border: 1.5px solid #3b82f6;">
                <app-icon name="trending-up" :size="26" style="color:#fff;"></app-icon>
              </div>
              <div class="theme-card-info">
                <div class="theme-card-title">
                  我很成熟
                  <span class="theme-active-tag" v-if="currentTheme === 'business'">当前使用</span>
                </div>
                <div class="theme-card-desc">科技商务点阵背景，经典深蓝与理性质感，沉稳大气。</div>
              </div>
            </div>
          </div>

          <!-- 交互反馈设置：触觉震动开关 -->
          <div class="settings-card-box" style="margin-top: 12px; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 14px;">
            <div style="min-width: 0; flex: 1;">
              <div style="font-size: 13px; font-weight: 700; color: var(--text-main);">触觉震动反馈</div>
              <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">输入、切换与保存记账时提供轻触震动</div>
            </div>
            <button
              type="button"
              @click="toggleHapticsEnabled"
              :aria-pressed="hapticsEnabled"
              style="height: 28px; min-width: 56px; padding: 0 12px; border-radius: 999px; border: 1px solid var(--border-subtle); font-size: 12px; font-weight: 700; cursor: pointer; flex-shrink: 0; transition: all 0.15s;"
              :style="hapticsEnabled ? 'background: var(--primary); color: #ffffff; border-color: var(--primary);' : 'background: var(--bg-subtle); color: var(--text-muted);'"
            >
              {{ hapticsEnabled ? '已开启' : '已关闭' }}
            </button>
          </div>
        </div>

        <!-- 模块 2: 暗号设置 -->
        <div v-if="settingsTab === 'security'" class="settings-module-body">
          <div class="settings-module-header" style="display: flex; align-items: flex-start; justify-content: space-between; gap: 8px;">
            <div>
              <div class="settings-module-title" style="display: flex; align-items: center; gap: 6px;">
                <img v-if="getCategoryImg('暗号设置')" :src="getCategoryImg('暗号设置')" class="w-10 h-10 object-contain" style="width: 18px; height: 18px;" alt="暗号设置" />
                <app-icon v-else name="lock" :size="16" style="color: var(--primary);" />
                <span>本地隐私暗号与密保</span>
              </div>
              <div class="settings-module-desc">点击下方标签展开管理纯本地隐私暗号与 Face ID 解锁：</div>
            </div>
            <button
              type="button"
              class="btn-sm"
              style="height: 28px; padding: 0 10px; font-size: 12px; font-weight: 700; border-radius: 999px; flex-shrink: 0;"
              @click="openPrivacyModal"
            >
              <app-icon name="shield" :size="12" /> 隐私声明
            </button>
          </div>

          <!-- 折叠项 1：本地隐私暗号保护 -->
          <div class="settings-card-box" style="margin-bottom: 10px;">
            <div @click="toggleSettingSection('sec_pwd')" style="display: flex; align-items: center; justify-content: space-between; cursor: pointer; gap: 8px;">
              <div style="display: flex; align-items: center; gap: 8px; min-width: 0;">
                <app-icon :name="hasPasswordRecord ? 'shield' : 'unlock'" :size="16" />
                <span style="font-size: 13.5px; font-weight: 700; color: var(--text-main);">本地隐私暗号保护</span>
              </div>
              <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                <span style="font-size: 11.5px; font-weight: 600;" :style="{ color: hasPasswordRecord ? '#16a34a' : 'var(--text-muted)' }">
                  {{ hasPasswordRecord ? '已开启' : '已关闭' }}
                </span>
                <span style="font-size: 12px; color: var(--text-muted);">{{ settingsExpanded.sec_pwd ? '▾' : '▸' }}</span>
              </div>
            </div>

            <div v-if="settingsExpanded.sec_pwd" style="margin-top: 12px; padding-top: 12px; border-top: 1px dashed var(--border-subtle);">
              <div style="font-size: 11.5px; color: var(--text-muted); margin-bottom: 10px; line-height: 1.45;">
                {{ hasPasswordRecord ? '采用纯本地 SHA-256 哈希加密防护，离开后台超 5 分钟将自动锁屏防窥。' : '当前无需暗号即可直接访问粮仓，可随时约定一个纯本地暗号。' }}
              </div>

              <div v-if="hasPasswordRecord && savedSecurityQuestion" style="background: var(--bg-card); padding: 10px 12px; border-radius: 8px; font-size: 12px; color: var(--text-main); margin-bottom: 12px; border: 1px dashed var(--border-subtle);">
                <div style="font-size: 11px; color: var(--text-muted); margin-bottom: 2px;">当前绑定的密保问题：</div>
                <div style="font-weight: 600;">{{ savedSecurityQuestion }}</div>
              </div>

              <div style="display: flex; gap: 10px;">
                <button v-if="!hasPasswordRecord" class="btn-primary" style="flex: 1; justify-content: center; padding: 9px; font-size: 13px;" @click="handleOpenPasswordSetup">
                  <app-icon name="plus" :size="13" /> 约定一个暗号
                </button>
                <template v-else>
                  <button class="btn-secondary" style="flex: 1; justify-content: center; padding: 9px; font-size: 13px;" @click="handleLockNow">
                    <app-icon name="lock" :size="13" /> 立即上锁
                  </button>
                  <button class="btn-secondary danger" style="flex: 1; justify-content: center; padding: 9px; font-size: 13px;" @click="handleRemovePassword">
                    <app-icon name="trash" :size="13" /> 清除暗号
                  </button>
                </template>
              </div>
            </div>
          </div>

          <!-- 折叠项 2：Face ID 快捷解锁 -->
          <div v-if="biometricSupported" class="settings-card-box">
            <div @click="toggleSettingSection('sec_bio')" style="display: flex; align-items: center; justify-content: space-between; cursor: pointer; gap: 8px;">
              <div style="display: flex; align-items: center; gap: 8px; min-width: 0;">
                <app-icon name="shield" :size="16"></app-icon>
                <span style="font-size: 13.5px; font-weight: 700; color: var(--text-main);">Face ID 快捷解锁</span>
              </div>
              <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                <span style="font-size: 11.5px; font-weight: 600;" :style="{ color: biometricEnabled ? '#16a34a' : 'var(--text-muted)' }">
                  {{ biometricEnabled ? '已开启' : '已关闭' }}
                </span>
                <span style="font-size: 12px; color: var(--text-muted);">{{ settingsExpanded.sec_bio ? '▾' : '▸' }}</span>
              </div>
            </div>

            <div v-if="settingsExpanded.sec_bio" style="margin-top: 12px; padding-top: 12px; border-top: 1px dashed var(--border-subtle); display: flex; align-items: center; justify-content: space-between; gap: 10px;">
              <div style="font-size: 11.5px; color: var(--text-muted); line-height: 1.45;">
                {{ biometricEnabled ? '已绑定本机 Face ID，锁屏唤醒时可直接刷脸解锁（仍保留暗号兜底）。' : '复用现有「暗号」主密码，开启后可调用本机 Face ID 快捷解锁。' }}
              </div>
              <label class="switch-toggle" style="flex-shrink: 0;">
                <input
                  type="checkbox"
                  :checked="biometricEnabled"
                  @change="toggleBiometricLock($event)"
                />
                <span class="slider round"></span>
              </label>
            </div>
          </div>
        </div>

        <!-- 模块 3: 重置设置 -->
        <div v-if="settingsTab === 'reset'" class="settings-module-body">
          <div class="settings-module-header">
            <div class="settings-module-title" style="display: flex; align-items: center; gap: 6px;">
              <img v-if="getCategoryImg('重置设置')" :src="getCategoryImg('重置设置')" class="w-10 h-10 object-contain" style="width: 18px; height: 18px;" alt="数据管理" />
              <app-icon v-else name="download" :size="16" style="color: var(--primary);" />
              <span>数据导入、备份与重置</span>
            </div>
            <div class="settings-module-desc">点击下方标签展开对应的数据迁移、备份与维护操作：</div>
          </div>

          <input id="backup-file-input" type="file" ref="backupFileInputRef" accept=".json,application/json" style="position: fixed; left: 0; top: 0; width: 1px; height: 1px; opacity: 0.001; z-index: -1;" @change="handleImportBackupFile" />
          <input id="csv-file-input" type="file" ref="csvFileInputRef" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style="position: fixed; left: 0; top: 0; width: 1px; height: 1px; opacity: 0.001; z-index: -1;" @change="handleCsvFileSelected" />

          <!-- 维护选项 0: 全量数据导出备份与导入恢复 -->
          <div class="settings-card-box" style="margin-bottom: 10px;">
            <div @click="toggleSettingSection('reset_json')" style="display: flex; justify-content: space-between; align-items: center; cursor: pointer; gap: 8px;">
              <div style="font-size: 13.5px; font-weight: 700; color: var(--text-main);"><app-icon name="box" :size="14"></app-icon> 全量数据备份与跨端恢复</div>
              <span style="font-size: 12px; color: var(--text-muted); flex-shrink: 0;">{{ settingsExpanded.reset_json ? '▾' : '▸' }}</span>
            </div>
            <div v-if="settingsExpanded.reset_json" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-subtle);">
              <div style="font-size: 11px; color: var(--text-muted); line-height: 1.45;">
                <span v-if="!expandedHints.backup">一键导出或导入全量备份文件，完整保留全部账目与配置</span>
                <span v-else>一键导出或导入全量备份文件，完整包含：账户、流水及凭证图片、资产趋势快照、自选行情代码及「喵咪管家」常用账户配置。</span>
                <button type="button" @click="toggleHint('backup')" style="border: none; background: transparent; padding: 0 4px; font-size: 11px; font-weight: 700; color: var(--primary); cursor: pointer;">{{ expandedHints.backup ? '收起 ▴' : '展开 ▾' }}</button>
              </div>
              <div style="margin-top: 10px; display: flex; gap: 8px; flex-wrap: wrap;">
                <button class="btn-sm" @click="exportBackupData" style="font-size: 12px; padding: 7px 14px; border-radius: 8px;">
                  <app-icon name="download" :size="13" /> 导出全量备份
                </button>
                <label for="backup-file-input" class="btn-sm" @click="backupFileInputRef && (backupFileInputRef.value = '')" style="font-size: 12px; padding: 7px 14px; border-radius: 8px; cursor: pointer; display: inline-flex; align-items: center; touch-action: manipulation;">
                  <app-icon name="upload" :size="13"></app-icon> 导入备份恢复数据
                </label>
              </div>
            </div>
          </div>

          <!-- 维护选项 0.2: 导入与分账本导出账单表格 -->
          <div class="settings-card-box" style="margin-bottom: 10px;">
            <div @click="toggleSettingSection('reset_csv')" style="display: flex; justify-content: space-between; align-items: center; cursor: pointer; gap: 8px;">
              <span style="font-size: 13.5px; font-weight: 700; color: var(--text-main);"><app-icon name="download" :size="14" /> 导入与分账本导出账单</span>
              <span style="font-size: 12px; color: var(--text-muted); flex-shrink: 0;">{{ settingsExpanded.reset_csv ? '▾' : '▸' }}</span>
            </div>
            <div v-if="settingsExpanded.reset_csv" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-subtle);">
              <div style="font-size: 11px; color: var(--text-muted); line-height: 1.45;">
                <span v-if="!expandedHints.csv">支持微信 / 支付宝 / 第三方账单导入与分账本导出</span>
                <span v-else>支持微信支付（.xlsx / .csv）、支付宝电子回单及第三方账单表格一键导入（自动识别编码、订单号去重、商户记忆库与待确认聚合点选）；也支持按指定账本单独导出账单表格。</span>
                <button type="button" @click="toggleHint('csv')" style="border: none; background: transparent; padding: 0 4px; font-size: 11px; font-weight: 700; color: var(--primary); cursor: pointer;">{{ expandedHints.csv ? '收起 ▴' : '展开 ▾' }}</button>
              </div>
              <div style="margin-top: 10px; display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
                <label for="csv-file-input" class="btn-sm" @click="csvFileInputRef && (csvFileInputRef.value = '')" style="font-size: 12px; padding: 7px 14px; border-radius: 8px; border-color: var(--primary); color: var(--primary); font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; touch-action: manipulation;">
                  <app-icon name="file" :size="13" /> 选择账单文件导入
                </label>
              </div>
              <div v-if="csvImportBatches.length > 0" style="margin-top: 10px; padding: 8px 10px; border-radius: 10px; background: rgba(239, 68, 68, 0.05); border: 1px solid rgba(239, 68, 68, 0.2); display: flex; flex-direction: column; gap: 6px;">
                <div style="font-size: 11.5px; font-weight: 700; color: #b91c1c;"><app-icon name="undo" :size="12" /> 24 小时内可撤销的导入记录 ({{ csvImportBatches.length }} 批)</div>
                <div v-for="b in csvImportBatches" :key="b.batchId" style="display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 11.5px;">
                  <span style="min-width: 0; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text-main);">
                    <app-icon name="file" :size="12" /> {{ b.fileName }} · <b>{{ b.count }} 笔</b> · {{ formatTime(b.importedAt) }}
                  </span>
                  <button type="button" class="btn-sm danger" @click="undoCsvImportBatch(b.batchId)" style="padding: 3px 9px; font-size: 11px; flex-shrink: 0; font-weight: 700;">
                    撤销此批
                  </button>
                </div>
              </div>
              <div style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-subtle); display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                <select v-model="csvExportTargetBook" class="form-select" style="flex: 1; min-width: 140px; height: 34px; min-height: 34px; font-size: 12px; padding: 0 24px 0 8px;">
                  <option value="">全部账本</option>
                  <option value="__daily__">日常账本</option>
                  <option v-for="b in availableBooks" :key="b" :value="b">{{ b }}</option>
                </select>
                <button class="btn-sm" @click="exportCsvByBook" style="font-size: 12px; padding: 7px 12px; border-radius: 8px; white-space: nowrap;">
                  <app-icon name="upload" :size="13" /> 导出账单表格
                </button>
              </div>
            </div>
          </div>

          <!-- 维护选项 0.5: iCloud 云端自动备份 -->
          <div class="settings-card-box" style="margin-bottom: 10px;">
            <div @click="toggleSettingSection('reset_icloud')" style="display: flex; justify-content: space-between; align-items: center; cursor: pointer; gap: 8px;">
              <span style="font-size: 13.5px; font-weight: 700; color: var(--text-main);"><app-icon name="cloud" :size="14" /> iCloud 云端自动备份</span>
              <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                <span style="font-size: 11.5px; font-weight: 600;" :style="{ color: icloudAutoBackup ? '#16a34a' : 'var(--text-muted)' }">
                  {{ icloudAutoBackup ? '已开启' : '已关闭' }}
                </span>
                <span style="font-size: 12px; color: var(--text-muted);">{{ settingsExpanded.reset_icloud ? '▾' : '▸' }}</span>
              </div>
            </div>
            <div v-if="settingsExpanded.reset_icloud" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-subtle);">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;">
                <div style="font-size: 11px; color: var(--text-muted); line-height: 1.45;">
                  <span v-if="!expandedHints.icloud">账单变动后自动静默备份</span>
                  <span v-else>每次新增、修改或删除账单后自动防抖静默备份；未启用 iCloud 时安全保存在本地。</span>
                  <button type="button" @click="toggleHint('icloud')" style="border: none; background: transparent; padding: 0 4px; font-size: 11px; font-weight: 700; color: var(--primary); cursor: pointer;">{{ expandedHints.icloud ? '收起 ▴' : '展开 ▾' }}</button>
                </div>
                <label class="switch-toggle" style="flex-shrink: 0;">
                  <input type="checkbox" v-model="icloudAutoBackup" @change="toggleIcloudAutoBackup" />
                  <span class="slider round"></span>
                </label>
              </div>
              <div style="margin-top: 8px; padding: 7px 10px; border-radius: 8px; background: var(--bg-subtle); border: 1px solid var(--border-subtle); font-size: 11px; color: var(--text-muted); line-height: 1.5;">
                <div>状态：{{ icloudStatusText }}</div>
                <div>最近本地/云端备份：{{ icloudLastBackupText }}</div>
              </div>
              <div style="margin-top: 8px; display: flex; gap: 8px; flex-wrap: wrap;">
                <button class="btn-sm" :disabled="icloudChecking" @click="checkIcloudEnvironment" style="font-size: 12px; padding: 6px 12px; border-radius: 8px;">
                  {{ icloudChecking ? '检测中...' : '检测 iCloud 状态' }}
                </button>
                <button class="btn-sm" @click="triggerCloudBackup(false)" style="font-size: 12px; padding: 6px 12px; border-radius: 8px;">
                  <app-icon name="cloud" :size="13" /> 立即备份一次
                </button>
              </div>
            </div>
          </div>

          <!-- 维护选项 1: 离线缓存重载 -->
          <div class="settings-card-box" style="margin-bottom: 10px;">
            <div @click="toggleSettingSection('reset_sw')" style="display: flex; justify-content: space-between; align-items: center; cursor: pointer; gap: 8px;">
              <span style="font-size: 13.5px; font-weight: 700; color: var(--text-main);"><app-icon name="refresh" :size="14"></app-icon> 离线缓存刷新</span>
              <span style="font-size: 12px; color: var(--text-muted); flex-shrink: 0;">{{ settingsExpanded.reset_sw ? '▾' : '▸' }}</span>
            </div>
            <div v-if="settingsExpanded.reset_sw" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-subtle); display: flex; justify-content: space-between; align-items: center; gap: 10px;">
              <div style="font-size: 11px; color: var(--text-muted); line-height: 1.45;">
                清除本地离线缓存并自动重载最新版本。
              </div>
              <button class="btn-sm" @click="forceReloadApp" style="white-space: nowrap; font-size: 12px; padding: 6px 12px; border-radius: 8px; flex-shrink: 0;">
                强制重载
              </button>
            </div>
          </div>

          <!-- 维护选项 2: 危险区域 - 清空所有本地账本数据 -->
          <div class="settings-card-box" style="border: 1px solid rgba(239, 68, 68, 0.3); background: rgba(239, 68, 68, 0.03);">
            <div @click="toggleSettingSection('reset_danger')" style="display: flex; justify-content: space-between; align-items: center; cursor: pointer; gap: 8px;">
              <div style="font-size: 13.5px; font-weight: 700; color: var(--danger); display: flex; align-items: center; gap: 6px;">
                <span><app-icon name="alert" :size="14" /> 危险区域：清空所有数据</span>
                <span style="font-size: 11px; font-weight: normal; color: var(--text-muted);">(不可撤销)</span>
              </div>
              <span style="font-size: 12px; color: var(--text-muted); flex-shrink: 0;">{{ settingsExpanded.reset_danger ? '▾' : '▸' }}</span>
            </div>
            <div v-if="settingsExpanded.reset_danger" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed rgba(239, 68, 68, 0.25);">
              <div style="font-size: 11px; color: var(--text-muted); line-height: 1.4;">
                清空本地存储的所有账户、流水明细及资产增长趋势快照，重置为空白粮仓。
              </div>
              <div style="margin-top: 10px; display: flex; justify-content: flex-end;">
                <button class="btn-sm danger" @click="confirmClearAllData" style="font-size: 12px; padding: 7px 14px; border-radius: 8px;">
                  <app-icon name="trash" :size="13"></app-icon> 清空所有数据 (重置空白粮仓)
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 模块 4: 版本历史 -->
        <div v-if="settingsTab === 'version'" class="settings-module-body">
          <div class="settings-module-header">
            <div class="settings-module-title" style="display: flex; align-items: center; gap: 6px;">
              <img v-if="getCategoryImg('版本历史')" :src="getCategoryImg('版本历史')" class="w-10 h-10 object-contain" style="width: 18px; height: 18px;" alt="版本历史" />
              <app-icon v-else name="book" :size="16" style="color: var(--primary);" />
              <span>粮仓版本迭代历史</span>
            </div>
            <div class="settings-module-desc">记录喵的粮仓自诞生起每一次功能演进与体验升级：</div>
          </div>

          <!-- 当前版本突出卡片 -->
          <div class="version-current-banner" style="margin-bottom: 12px;">
            <div>
              <div class="version-current-badge" style="font-size: 11.5px; padding: 2px 8px; border-radius: 999px; display: inline-flex; align-items: center; gap: 4px; margin-bottom: 4px;">
                <img v-if="getCategoryImg('猫爪')" :src="getCategoryImg('猫爪')" class="w-10 h-10 object-contain" style="width: 14px; height: 14px;" alt="猫爪" />
                <app-icon v-else name="sparkles" :size="13" style="color: var(--primary);" />
                <span>喵觉得超棒版</span>
              </div>
              <div style="font-size: 17px; font-weight: 800; color: var(--text-main); margin-top: 2px;">
                喵的粮仓 {{ currentVersion }}
              </div>
              <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
                更新时间: {{ currentVersionDate }} · 累计第 {{ versionHistoryList.length }} 次更新
              </div>
            </div>
            <div style="font-size: 32px; line-height: 1; user-select: none; opacity: 0.9; display: flex; align-items: center; justify-content: center;">
              <img v-if="getCategoryImg('猫爪')" :src="getCategoryImg('猫爪')" class="w-10 h-10 object-contain" style="width: 36px; height: 36px;" alt="猫爪" />
              <app-icon v-else name="sparkles" :size="28" style="color: var(--primary);" />
            </div>
          </div>

          <!-- 版本时间轴列表 (滚动展示) -->
          <div class="version-timeline-container" style="max-height: 48vh; overflow-y: auto; padding-right: 2px;">
            <div
              v-for="(ver, vIdx) in versionHistoryList"
              :key="ver.version"
              class="version-card"
              :class="{ 'is-current': ver.version === currentVersion }"
            >
              <div class="version-card-header">
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span class="version-tag-pill">{{ ver.version }}</span>
                  <span v-if="ver.version === currentVersion" style="font-size: 11px; color: var(--primary); font-weight: 700;">★ 当前版本</span>
                </div>
                <span class="version-date"><span>第 {{ versionHistoryList.length - vIdx }} 次</span> · <app-icon name="calendar" :size="12"></app-icon> {{ ver.date }}</span>
              </div>
              <div class="version-title" style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
                <span>{{ ver.title }}</span>
                <button
                  v-if="ver.version !== currentVersion"
                  type="button"
                  @click="toggleVersion(ver.version)"
                  style="border: none; background: transparent; padding: 2px 4px; font-size: 11px; font-weight: 700; color: var(--primary); cursor: pointer; flex-shrink: 0; white-space: nowrap;"
                >
                  {{ expandedVersions[ver.version] ? '收起 ▴' : '展开 ▾' }}
                </button>
              </div>
              <ul v-if="ver.version === currentVersion || expandedVersions[ver.version]" class="version-features-list">
                <li v-for="(feat, fIdx) in ver.features" :key="fIdx">{{ feat }}</li>
              </ul>
            </div>
          </div>
        </div>

        <!-- 模块 5: 功能设置（首页总览展示开关 + 全局记账与统计规则） -->
        <div v-if="settingsTab === 'market'" class="settings-module-body">
          <div class="settings-module-header">
            <div class="settings-module-title" style="display: flex; align-items: center; gap: 6px;">
              <img v-if="getCategoryImg('总览设置')" :src="getCategoryImg('总览设置')" class="w-10 h-10 object-contain" style="width: 18px; height: 18px;" alt="功能设置" />
              <app-icon v-else name="settings" :size="16"></app-icon>
              <span>功能设置</span>
            </div>
            <div class="settings-module-desc">管理首页「总览」展示模块及全局记账、账期与标签偏好：</div>
          </div>

          <div style="font-size: 11px; font-weight: 700; color: var(--text-muted); margin: 2px 0 6px 2px;">首页总览模块（展示与开关）</div>

          <!-- 折叠项 0：总览极简模式 -->
          <div class="settings-card-box" style="margin-bottom: 10px;">
            <div @click="toggleSettingSection('mkt_minimal')" style="display: flex; justify-content: space-between; align-items: center; cursor: pointer; gap: 8px;">
              <span style="font-weight: 700; font-size: 13.5px; color: var(--text-main); display:inline-flex; align-items:center; gap:6px;"><app-icon name="tag" :size="15"></app-icon> 总览极简模式</span>
              <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                <span style="font-size: 11.5px; font-weight: 600;" :style="{ color: overviewMinimalMode ? '#16a34a' : 'var(--text-muted)' }">
                  {{ overviewMinimalMode ? '已开启' : '已关闭' }}
                </span>
                <span style="font-size: 12px; color: var(--text-muted);">{{ settingsExpanded.mkt_minimal ? '▾' : '▸' }}</span>
              </div>
            </div>
            <div v-if="settingsExpanded.mkt_minimal" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-subtle); display: flex; justify-content: space-between; align-items: center; gap: 10px;">
              <div style="font-size: 11.5px; color: var(--text-muted);">隐藏余粮跑道、摸鱼回本、行情看板，首屏仅留净资产与流水</div>
              <label class="switch-toggle" style="flex-shrink: 0;">
                <input type="checkbox" :checked="overviewMinimalMode" @change="toggleOverviewMinimalMode" />
                <span class="slider round"></span>
              </label>
            </div>
          </div>

          <!-- 折叠项 0.5：月度预算与首页展示 -->
          <div class="settings-card-box" style="margin-bottom: 10px;">
            <div @click="toggleSettingSection('mkt_budget')" style="display: flex; justify-content: space-between; align-items: center; cursor: pointer; gap: 8px;">
              <span style="font-weight: 700; font-size: 13.5px; color: var(--text-main); display:inline-flex; align-items:center; gap:6px;"><img src="icons/category/月度预算.png" style="width:16px;height:16px;object-fit:contain;" alt=""> 月度预算管理</span>
              <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                <span style="font-size: 11.5px; font-weight: 600;" :style="{ color: showBudgetOnOverview ? '#16a34a' : 'var(--text-muted)' }">
                  {{ showBudgetOnOverview ? '已开启' : '已关闭' }}
                </span>
                <span style="font-size: 12px; color: var(--text-muted);">{{ settingsExpanded.mkt_budget ? '▾' : '▸' }}</span>
              </div>
            </div>
            <div v-if="settingsExpanded.mkt_budget" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-subtle); display: flex; flex-direction: column; gap: 10px;">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;">
                <div style="font-size: 11.5px; color: var(--text-muted);">在首页总资产卡片内展示月度预算与日均可用额度</div>
                <label class="switch-toggle" style="flex-shrink: 0;">
                  <input type="checkbox" v-model="showBudgetOnOverview" @change="saveShowBudgetOnOverview" />
                  <span class="slider round"></span>
                </label>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
                <span style="font-size: 11.5px; color: var(--text-muted);">
                  {{ monthlyBudgetSummary.total > 0 ? \`本月总预算 ¥\${formatNumber(monthlyBudgetSummary.total)}\` : '暂未设置本月总预算' }}
                </span>
                <button type="button" class="btn-secondary" style="padding: 5px 12px; font-size: 12px; border-radius: 8px;" @click="openBudgetModal">
                  配置预算金额 ›
                </button>
              </div>
            </div>
          </div>

          <!-- 折叠项 0.8：资金到期提醒设置 -->
          <div class="settings-card-box" style="margin-bottom: 10px;">
            <div @click="toggleSettingSection('mkt_reminder')" style="display: flex; justify-content: space-between; align-items: center; cursor: pointer; gap: 8px;">
              <span style="font-weight: 700; font-size: 13.5px; color: var(--text-main); display:inline-flex; align-items:center; gap:6px;"><img src="icons/category/还款与借贷到期提醒.png" style="width:16px;height:16px;object-fit:contain;" alt=""> 还款与借贷到期提醒</span>
              <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                <span style="font-size: 12px; color: var(--text-muted);">{{ settingsExpanded.mkt_reminder ? '▾' : '▸' }}</span>
              </div>
            </div>
            <div v-if="settingsExpanded.mkt_reminder" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-subtle); display: flex; flex-direction: column; gap: 8px;">
              <div style="font-size: 11.5px; color: var(--text-muted);">首页展示方式：</div>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                <button
                  type="button"
                  class="btn-sm"
                  @click="setDueReminderDisplayMode('badge')"
                  :style="{
                    width: '100%',
                    height: '34px',
                    padding: '0 10px',
                    fontSize: '12px',
                    borderRadius: '8px',
                    fontWeight: 700,
                    justifyContent: 'center',
                    boxSizing: 'border-box',
                    background: dueReminderDisplayMode === 'badge' ? 'var(--primary)' : 'var(--bg-subtle)',
                    color: dueReminderDisplayMode === 'badge' ? '#fff' : 'var(--text-main)',
                    borderColor: dueReminderDisplayMode === 'badge' ? 'var(--primary)' : 'var(--border-subtle)'
                  }"
                >
                  <app-icon name="tag" :size="12"></app-icon> 角标收起（极简）
                </button>
                <button
                  type="button"
                  class="btn-sm"
                  @click="setDueReminderDisplayMode('card')"
                  :style="{
                    width: '100%',
                    height: '34px',
                    padding: '0 10px',
                    fontSize: '12px',
                    borderRadius: '8px',
                    fontWeight: 700,
                    justifyContent: 'center',
                    boxSizing: 'border-box',
                    background: dueReminderDisplayMode === 'card' ? 'var(--primary)' : 'var(--bg-subtle)',
                    color: dueReminderDisplayMode === 'card' ? '#fff' : 'var(--text-main)',
                    borderColor: dueReminderDisplayMode === 'card' ? 'var(--primary)' : 'var(--border-subtle)'
                  }"
                >
                  <app-icon name="calendar" :size="12"></app-icon> 首页直接展开
                </button>
                <div style="height: 34px; display: flex; align-items: center; padding: 0 10px; border-radius: 8px; background: var(--bg-subtle); border: 1px solid var(--border-subtle); font-size: 12px; color: var(--text-muted); box-sizing: border-box;">
                  提醒提前天数
                </div>
                <select
                  :value="reminderLeadDays"
                  @change="setReminderLeadDays(Number($event.target.value))"
                  class="form-select"
                  style="width: 100%; height: 34px; min-height: 34px; max-height: 34px; line-height: 32px; font-size: 12px; padding: 0 26px 0 10px; border-radius: 8px; background-position: right 8px center;"
                >
                  <option :value="0">仅当天提醒</option>
                  <option :value="1">提前 1 天</option>
                  <option :value="2">提前 2 天</option>
                  <option :value="3">提前 3 天</option>
                  <option :value="5">提前 5 天</option>
                  <option :value="7">提前 7 天</option>
                </select>
                <div style="height: 34px; display: flex; align-items: center; padding: 0 10px; border-radius: 8px; background: var(--bg-subtle); border: 1px solid var(--border-subtle); font-size: 12px; color: var(--text-muted); box-sizing: border-box;">
                  当前待办：{{ unifiedDueTodos.length }} 笔
                </div>
                <button type="button" class="btn-secondary" style="width: 100%; height: 34px; padding: 0 10px; font-size: 12px; border-radius: 8px; justify-content: center; box-sizing: border-box;" @click="showThemeModal = false; openDueTodoSheet()">
                  查看待办弹窗 ›
                </button>
              </div>
            </div>
          </div>

          <!-- 折叠项 1：粮仓余粮 -->
          <div class="settings-card-box" style="margin-bottom: 10px;">
            <div @click="toggleSettingSection('mkt_runway')" style="display: flex; justify-content: space-between; align-items: center; cursor: pointer; gap: 8px;">
              <span style="font-weight: 700; font-size: 13.5px; color: var(--text-main); display:inline-flex; align-items:center; gap:6px;"><img src="icons/category/粮仓.png" style="width:16px;height:16px;object-fit:contain;" alt=""> 粮仓余粮</span>
              <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                <span style="font-size: 11.5px; font-weight: 600;" :style="{ color: showRunwayBoard ? '#16a34a' : 'var(--text-muted)' }">
                  {{ showRunwayBoard ? '已开启' : '已关闭' }}
                </span>
                <span style="font-size: 12px; color: var(--text-muted);">{{ settingsExpanded.mkt_runway ? '▾' : '▸' }}</span>
              </div>
            </div>
            <div v-if="settingsExpanded.mkt_runway" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-subtle); display: flex; justify-content: space-between; align-items: center; gap: 10px;">
              <div style="font-size: 11.5px; color: var(--text-muted);">展示不卖投资、仅靠活期现金可维持天数</div>
              <label class="switch-toggle" style="flex-shrink: 0;">
                <input type="checkbox" v-model="showRunwayBoard" @change="saveRunwayBoardSetting" />
                <span class="slider round"></span>
              </label>
            </div>
          </div>

          <!-- 折叠项 1.2：未来现金流预警雷达 -->
          <div class="settings-card-box" style="margin-bottom: 10px;">
            <div @click="toggleSettingSection('mkt_radar')" style="display: flex; justify-content: space-between; align-items: center; cursor: pointer; gap: 8px;">
              <span style="font-weight: 700; font-size: 13.5px; color: var(--text-main); display:inline-flex; align-items:center; gap:6px;"><img src="icons/category/未来现金流预警雷达.png" style="width:16px;height:16px;object-fit:contain;" alt=""> 未来现金流预警雷达</span>
              <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                <span style="font-size: 11.5px; font-weight: 600;" :style="{ color: showCashflowRadar ? '#16a34a' : 'var(--text-muted)' }">
                  {{ showCashflowRadar ? '已开启' : '已关闭' }}
                </span>
                <span style="font-size: 12px; color: var(--text-muted);">{{ settingsExpanded.mkt_radar ? '▾' : '▸' }}</span>
              </div>
            </div>
            <div v-if="settingsExpanded.mkt_radar" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-subtle); display: flex; justify-content: space-between; align-items: center; gap: 10px;">
              <div style="font-size: 11.5px; color: var(--text-muted);">按日推演未来 30/60 天信用卡还款、借贷与常付后的活期余额曲线，提前防断流</div>
              <label class="switch-toggle" style="flex-shrink: 0;">
                <input type="checkbox" v-model="showCashflowRadar" @change="saveCashflowRadarSetting" />
                <span class="slider round"></span>
              </label>
            </div>
          </div>

          <!-- 折叠项 1.5：带薪摸鱼回本卡片 -->
          <div class="settings-card-box" style="margin-bottom: 10px;">
            <div @click="toggleSettingSection('mkt_moyu')" style="display: flex; justify-content: space-between; align-items: center; cursor: pointer; gap: 8px;">
              <span style="font-weight: 700; font-size: 13.5px; color: var(--text-main); display:inline-flex; align-items:center; gap:6px;"><img src="icons/category/带薪摸鱼.png" style="width:16px;height:16px;object-fit:contain;" alt=""> 带薪摸鱼</span>
              <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                <span style="font-size: 11.5px; font-weight: 600;" :style="{ color: showMoyuBoard ? '#16a34a' : 'var(--text-muted)' }">
                  {{ showMoyuBoard ? '已开启' : '已关闭' }}
                </span>
                <span style="font-size: 12px; color: var(--text-muted);">{{ settingsExpanded.mkt_moyu ? '▾' : '▸' }}</span>
              </div>
            </div>
            <div v-if="settingsExpanded.mkt_moyu" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-subtle); display: flex; justify-content: space-between; align-items: center; gap: 10px;">
              <div style="font-size: 11.5px; color: var(--text-muted);">按生命工时时薪娱乐测算今日/本月/本年摸鱼回本金额（不计入真实资产余额）</div>
              <label class="switch-toggle" style="flex-shrink: 0;">
                <input type="checkbox" v-model="showMoyuBoard" @change="saveMoyuBoardSetting" />
                <span class="slider round"></span>
              </label>
            </div>
          </div>

          <!-- 折叠项 2：自选行情看板（自选监控列表紧贴挂载在此标签内） -->
          <div class="settings-card-box" style="margin-bottom: 10px;">
            <div @click="toggleSettingSection('mkt_board')" style="display: flex; justify-content: space-between; align-items: center; cursor: pointer; gap: 8px;">
              <span style="font-weight: 700; font-size: 13.5px; color: var(--text-main); display:inline-flex; align-items:center; gap:6px;"><img src="icons/category/行情看板.png" style="width:16px;height:16px;object-fit:contain;" alt=""> 自选行情看板</span>
              <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                <span style="font-size: 11.5px; font-weight: 600;" :style="{ color: showMarketBoard ? '#16a34a' : 'var(--text-muted)' }">
                  {{ showMarketBoard ? '已开启' : '已关闭' }}
                </span>
                <span style="font-size: 12px; color: var(--text-muted);">{{ settingsExpanded.mkt_board ? '▾' : '▸' }}</span>
              </div>
            </div>
            <div v-if="settingsExpanded.mkt_board" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-subtle);">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;">
                <div style="font-size: 11.5px; color: var(--text-muted);">开启后在首页总资产下方展示实时行情卡片，并可配置自选代码</div>
                <label class="switch-toggle" style="flex-shrink: 0;">
                  <input type="checkbox" v-model="showMarketBoard" @change="saveMarketBoardSetting" />
                  <span class="slider round"></span>
                </label>
              </div>

              <!-- 自选代码管理区（仅当勾选开启行情看板时展示在当前标签下） -->
              <div v-if="showMarketBoard" style="margin-top: 12px; padding-top: 12px; border-top: 1px dashed var(--border-subtle);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                  <span style="font-weight: 700; font-size: 12.5px; color: var(--text-main);"><app-icon name="list" :size="13"></app-icon> 当前自选监控列表 ({{ marketSymbols.length }})</span>
                  <button class="btn-sm" @click="refreshMarketQuotes" style="padding: 2px 8px; font-size: 11px;">
                    <app-icon name="refresh" :size="12"></app-icon> 立即刷新
                  </button>
                </div>

                <!-- 当前监控列表 tags -->
                <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px;">
                  <div
                    v-for="(sym, idx) in marketSymbols"
                    :key="sym"
                    style="display: inline-flex; align-items: center; gap: 6px; background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: 8px; padding: 4px 8px; font-size: 12px; font-weight: 600;"
                  >
                    <span>{{ getSymbolDisplayLabel(sym) }}</span>
                    <span style="color: var(--text-muted); font-size: 10px;">({{ sym }})</span>
                    <button
                      type="button"
                      @click="removeMarketSymbol(idx)"
                      style="border: none; background: none; color: #ef4444; font-weight: bold; cursor: pointer; padding: 0 2px; font-size: 13px;"
                      title="移除自选"
                    >×</button>
                  </div>
                </div>

                <!-- 快捷添加常用行情 -->
                <div style="margin-bottom: 10px;">
                  <div style="font-size: 11.5px; color: var(--text-muted); margin-bottom: 6px; font-weight: 600;"><app-icon name="sparkles" :size="12"></app-icon> 快捷添加常用资产:</div>
                  <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                    <button
                      v-for="preset in marketPresets"
                      :key="preset.code"
                      type="button"
                      class="btn-sm"
                      :disabled="marketSymbols.includes(preset.code)"
                      @click="addMarketSymbol(preset.code)"
                      style="padding: 4px 8px; font-size: 11px;"
                    >
                      {{ preset.name }} ({{ preset.code }})
                    </button>
                  </div>
                </div>

                <!-- 自定义添加输入框 -->
                <div style="display: flex; gap: 8px;">
                  <input
                    type="text"
                    v-model="customSymbolInput"
                    class="form-input"
                    placeholder="输入代码 如: 600519、000001、sh600519、XAU (不支持输入名称)"
                    style="flex: 1; font-size: 12px;"
                    @keyup.enter="handleCustomSymbolAdd"
                  />
                  <button
                    type="button"
                    class="btn-primary"
                    @click="handleCustomSymbolAdd"
                    style="padding: 6px 14px; font-size: 12.5px; white-space: nowrap;"
                  >
                    + 添加
                  </button>
                </div>
                <div style="font-size: 11px; color: var(--text-muted); margin-top: 6px; line-height: 1.4;">
                  <app-icon name="alert" :size="12"></app-icon> <strong>重要提示</strong>：必须输入股票/黄金代码（如 A股 <code>600519</code>、<code>000001</code>、黄金 <code>XAU</code>），暂不支持输入股票中文名称。
                </div>
              </div>
            </div>
          </div>

          <div style="font-size: 11px; font-weight: 700; color: var(--text-muted); margin: 12px 0 6px 2px;">记账与统计规则（全局偏好）</div>

          <!-- 折叠项 0.2：剪贴板自动识别开关 -->
          <div class="settings-card-box" style="margin-bottom: 10px;">
            <div @click="toggleSettingSection('mkt_clipboard')" style="display: flex; justify-content: space-between; align-items: center; cursor: pointer; gap: 8px;">
              <span style="font-weight: 700; font-size: 13.5px; color: var(--text-main); display:inline-flex; align-items:center; gap:6px;"><app-icon name="receipt" :size="15"></app-icon> 切回前台自动识别剪贴板</span>
              <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                <span style="font-size: 11.5px; font-weight: 600;" :style="{ color: autoClipboardBill ? '#16a34a' : 'var(--text-muted)' }">
                  {{ autoClipboardBill ? '已开启' : '已关闭' }}
                </span>
                <span style="font-size: 12px; color: var(--text-muted);">{{ settingsExpanded.mkt_clipboard ? '▾' : '▸' }}</span>
              </div>
            </div>
            <div v-if="settingsExpanded.mkt_clipboard" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-subtle); display: flex; justify-content: space-between; align-items: center; gap: 10px;">
              <div style="font-size: 11.5px; color: var(--text-muted); line-height: 1.45;">
                <span v-if="!expandedHints.clip">切回应用自动识别剪贴板（仅本地）</span>
                <span v-else>开启后切回应用时自动读取剪贴板账单或截图预填（仅本地处理，绝不上传）</span>
                <button type="button" @click="toggleHint('clip')" style="border: none; background: transparent; padding: 0 4px; font-size: 11px; font-weight: 700; color: var(--primary); cursor: pointer;">{{ expandedHints.clip ? '收起 ▴' : '展开 ▾' }}</button>
              </div>
              <label class="switch-toggle" style="flex-shrink: 0;">
                <input type="checkbox" v-model="autoClipboardBill" @change="saveAutoClipboardBill" />
                <span class="slider round"></span>
              </label>
            </div>
          </div>

          <!-- 折叠项 0.5：月度账期起始日（发薪日周期） -->
          <div class="settings-card-box" style="margin-bottom: 10px;">
            <div @click="toggleSettingSection('mkt_cycle')" style="display: flex; justify-content: space-between; align-items: center; cursor: pointer; gap: 8px;">
              <span style="font-weight: 700; font-size: 13.5px; color: var(--text-main); display:inline-flex; align-items:center; gap:6px;"><app-icon name="calendar" :size="15"></app-icon> 月度账期起始日</span>
              <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                <span style="font-size: 11.5px; font-weight: 600; color: var(--primary);">每月 {{ monthlyCycleStartDay }} 号</span>
                <span style="font-size: 12px; color: var(--text-muted);">{{ settingsExpanded.mkt_cycle ? '▾' : '▸' }}</span>
              </div>
            </div>
            <div v-if="settingsExpanded.mkt_cycle" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-subtle); display: flex; flex-direction: column; gap: 8px;">
              <div style="font-size: 11.5px; color: var(--text-muted); line-height: 1.45;">
                按发薪日统计月度收支与预算（支持 1~28 号，默认 1 号为自然月），总览、统计月报与喵管家同步生效。
              </div>
              <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                <span style="font-size: 12.5px; font-weight: 700; color: var(--text-main);">每月起始日</span>
                <select
                  :value="monthlyCycleStartDay"
                  @change="setMonthlyCycleStartDay($event.target.value)"
                  class="form-select"
                  style="width: auto; min-width: 140px; height: 34px; font-size: 12.5px;"
                >
                  <option v-for="d in 28" :key="'cycle-d-' + d" :value="d">每月 {{ d }} 号{{ d === 1 ? '（自然月）' : '' }}</option>
                </select>
              </div>
              <div style="font-size: 11.5px; font-weight: 600; color: var(--primary); background: rgba(225, 29, 72, 0.06); padding: 6px 10px; border-radius: 8px;">
                当前账期：{{ currentCycleRange.startDate }} ~ {{ currentCycleRange.endDate }}
              </div>
            </div>
          </div>

          <!-- 折叠项 0.6：流水自定义标签管理 -->
          <div class="settings-card-box" style="margin-bottom: 10px;">
            <div @click="toggleSettingSection('mkt_tags')" style="display: flex; justify-content: space-between; align-items: center; cursor: pointer; gap: 8px;">
              <span style="font-weight: 700; font-size: 13.5px; color: var(--text-main); display:inline-flex; align-items:center; gap:6px;"><app-icon name="tag" :size="15"></app-icon> 流水自定义标签</span>
              <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                <span style="font-size: 11.5px; font-weight: 600; color: var(--text-muted);">{{ customTxTags.length }} 个</span>
                <span style="font-size: 12px; color: var(--text-muted);">{{ settingsExpanded.mkt_tags ? '▾' : '▸' }}</span>
              </div>
            </div>
            <div v-if="settingsExpanded.mkt_tags" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-subtle); display: flex; flex-direction: column; gap: 8px;">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
                <span style="font-size: 11.5px; color: var(--text-muted);">点「管理标签」后可删除，不影响历史流水</span>
                <button type="button" class="btn-sm" style="height: 26px; padding: 0 8px; font-size: 11px; flex-shrink: 0;" @click="managingTxTags = !managingTxTags">
                  {{ managingTxTags ? '完成' : '管理标签' }}
                </button>
              </div>
              <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                <span
                  v-for="tg in customTxTags"
                  :key="'set-tg-' + tg"
                  class="pill"
                  style="height: 26px; padding: 0 10px; font-size: 11.5px; margin: 0;"
                >
                  #{{ tg }}
                  <button
                    v-if="managingTxTags"
                    type="button"
                    @click="deleteCustomTxTag(tg)"
                    style="border: none; background: transparent; color: #e11d48; font-weight: 800; margin-left: 4px; cursor: pointer; padding: 0;"
                  >✕</button>
                </span>
              </div>
              <div style="display: flex; gap: 6px;">
                <input
                  type="text"
                  v-model="newSettingTagInput"
                  class="form-input"
                  placeholder="新建常用标签..."
                  style="height: 32px; font-size: 12px; flex: 1;"
                  @keyup.enter.prevent="handleAddSettingTag"
                />
                <button type="button" class="btn-sm" style="height: 32px; padding: 0 10px; font-size: 11.5px; font-weight: 700;" @click="handleAddSettingTag">+ 添加</button>
              </div>
            </div>
          </div>

          <!-- 折叠项 3：生命工时折算 -->
          <div class="settings-card-box" style="margin-bottom: 10px;">
            <div @click="toggleSettingSection('mkt_work')" style="display: flex; justify-content: space-between; align-items: center; cursor: pointer; gap: 8px;">
              <span style="font-weight: 700; font-size: 13.5px; color: var(--text-main); display:inline-flex; align-items:center; gap:6px;"><img src="icons/category/带薪摸鱼.png" style="width:16px;height:16px;object-fit:contain;" alt=""> 生命工时视角</span>
              <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                <span style="font-size: 11.5px; font-weight: 600;" :style="{ color: showWorkHours ? '#16a34a' : 'var(--text-muted)' }">
                  {{ showWorkHours ? '已开启' : '已关闭' }}
                </span>
                <span style="font-size: 12px; color: var(--text-muted);">{{ settingsExpanded.mkt_work ? '▾' : '▸' }}</span>
              </div>
            </div>
            <div v-if="settingsExpanded.mkt_work" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-subtle);">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;">
                <div style="font-size: 11.5px; color: var(--text-muted);">将每笔支出与「物记」购入总价折算为对应工资金额时长</div>
                <label class="switch-toggle" style="flex-shrink: 0;">
                  <input type="checkbox" v-model="showWorkHours" @change="saveWorkHoursSettings" />
                  <span class="slider round"></span>
                </label>
              </div>
              <div v-if="showWorkHours" style="margin-top: 12px; padding-top: 12px; border-top: 1px dashed var(--border-subtle);">
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                  <div>
                    <label style="display: block; font-size: 11px; font-weight: 600; color: var(--text-secondary); margin-bottom: 4px;">月到手收入 (元)</label>
                    <input type="number" step="100" min="0" v-model.number="workMonthlyIncome" @input="saveWorkHoursSettings" class="form-input" placeholder="如 10000" style="height: 36px; font-size: 13px;" />
                  </div>
                  <div>
                    <label style="display: block; font-size: 11px; font-weight: 600; color: var(--text-secondary); margin-bottom: 4px;">每月工作时长 (小时)</label>
                    <input type="number" step="1" min="1" v-model.number="workMonthlyHours" @input="saveWorkHoursSettings" class="form-input" placeholder="默认 174" style="height: 36px; font-size: 13px;" />
                  </div>
                </div>
                <div style="margin-top: 8px; font-size: 11.5px; color: var(--text-muted); display: flex; justify-content: space-between; flex-wrap: wrap; gap: 6px;">
                  <span v-if="hourlyWage > 0">当前时薪：<b style="color: var(--primary);">¥{{ hourlyWage.toFixed(2) }} / 小时</b></span>
                  <span v-else>填写月到手收入后自动计算时薪（默认按 21.75 天 × 8 小时 = 174h）</span>
                  <span v-if="hourlyWage > 0">买杯 ¥28 奶茶 ≈ <b style="color: var(--text-main);">{{ formatWorkHours(28) }}</b></span>
                </div>
              </div>
            </div>
          </div>

          <!-- 折叠项 4：专题账本与关键词自动归类 -->
          <div class="settings-card-box">
            <div @click="toggleSettingSection('mkt_books')" style="display: flex; justify-content: space-between; align-items: center; cursor: pointer; gap: 8px;">
              <span style="font-weight: 700; font-size: 13.5px; color: var(--text-main); display:inline-flex; align-items:center; gap:6px;"><app-icon name="book" :size="14" /> 专题账本与关键词归类</span>
              <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                <span style="font-size: 12px; color: var(--text-muted);">{{ settingsExpanded.mkt_books ? '▾' : '▸' }}</span>
              </div>
            </div>
            <div v-if="settingsExpanded.mkt_books" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-subtle);">
              <div style="font-size: 11px; color: var(--text-muted); line-height: 1.45; margin-bottom: 10px;">
                全局账户余额保持唯一；给专题账本填上常用关键词后，以后对喵管家说「狗粮20」就会自动归入该账本，不用额外再写账本名。
              </div>

              <div v-for="b in availableBooks" :key="'bk-' + b" style="padding: 8px 10px; border-radius: 8px; background: var(--bg-card); border: 1px solid var(--border-subtle); margin-bottom: 8px;">
                <div style="font-size: 12px; font-weight: 700; color: var(--text-main); margin-bottom: 5px;"><app-icon name="book" :size="12" /> {{ b }}</div>
                <input
                  type="text"
                  :value="(bookKeywordsMap[b] || []).join(', ')"
                  @change="updateBookKeywords(b, $event.target.value)"
                  class="form-input"
                  placeholder="自动归类关键词，逗号分隔（如：猫粮, 狗粮, 猫砂）"
                  style="height: 32px; font-size: 11.5px;"
                />
              </div>

              <div style="display: flex; gap: 8px; margin-top: 6px;">
                <input
                  type="text"
                  v-model="newBookNameInput"
                  class="form-input"
                  placeholder="新建专题账本名（如：装修、旅行）"
                  style="flex: 1; height: 34px; font-size: 12px;"
                  @keyup.enter="addNewBookTopic"
                />
                <button type="button" class="btn-primary" @click="addNewBookTopic" style="padding: 0 12px; height: 34px; font-size: 12px; white-space: nowrap;">+ 新建</button>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
    `
  };
});
