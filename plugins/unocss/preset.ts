import type { Preset, Rule, UserShortcuts, Variant } from 'unocss';

/**
 * 规则配置
 */

const rules: Rule<Object>[] = [];

/**
 * 快捷方式
 */
const shortcuts: UserShortcuts = [
  // 隐藏滚动条：不占布局宽度，触摸滚动交互不受影响
  ['hide-scrollbar', '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden'],
];

/**
 * 主题
 */
const theme: Object = {
};

// 变体
/**
 * 变体配置
 */
const variants: Variant<Object>[] = [];

// 组合预设并导出
export default function presetThelastcookies(): Preset {
  return {
    name: 'preset-thelastcookies',
    rules,
    shortcuts,
    theme,
    variants,
  };
}
