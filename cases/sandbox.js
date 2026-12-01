/* 案例页使用独立沙箱存储，不写入正式钱包 */
(function () {
  if (window.OPS_CONFIG && OPS_CONFIG.caseStorageKey) OPS_CONFIG.storageKey = OPS_CONFIG.caseStorageKey;
})();
