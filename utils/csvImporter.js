(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CsvImporter = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  function parseCsvRows(text) {
    const rows = [];
    let row = [];
    let cell = '';
    let inQuotes = false;
    const cleanText = String(text || '').replace(/^\uFEFF/, '');
    for (let i = 0; i < cleanText.length; i++) {
      const ch = cleanText[i];
      if (inQuotes) {
        if (ch === '"') {
          if (cleanText[i + 1] === '"') {
            cell += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          cell += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          row.push(cell.trim());
          cell = '';
        } else if (ch === '\r' || ch === '\n') {
          if (ch === '\r' && cleanText[i + 1] === '\n') i++;
          row.push(cell.trim());
          if (row.some(c => c !== '')) rows.push(row);
          row = [];
          cell = '';
        } else {
          cell += ch;
        }
      }
    }
    row.push(cell.trim());
    if (row.some(c => c !== '')) rows.push(row);
    return rows;
  }

  function mapExternalCsvCategory(extCat, type, expenseCategories = [], incomeCategories = []) {
    const c = String(extCat || '').trim();
    if (type === 'income') {
      if (/工资|薪资|薪水|发薪/.test(c)) return '工资薪酬';
      if (/兼职|副业|外快|稿费/.test(c)) return '兼职副业';
      if (/奖金|分红|年终/.test(c)) return '奖金分红';
      if (/理财|利息|收益|基金|股票/.test(c)) return '投资理财';
      if (/退款|报销|返现|理赔/.test(c)) return '退款返还';
      if (/礼金|红包|人情/.test(c)) return '礼金人情';
      if (/营业|盈余|生意/.test(c)) return '营业盈余';
      return (incomeCategories || []).find(x => x.name === c)?.name || '其他收入';
    }
    if (/餐饮|三餐|美食|饮食|早饭|午饭|晚饭|夜宵|零食|奶茶|咖啡|外卖/.test(c)) return '餐饮美食';
    if (/日用|日常|居家|家居|百货|生活/.test(c)) return '日用百货';
    if (/交通|出行|打车|地铁|公交|高铁|机票|加油/.test(c)) return '交通出行';
    if (/购物|网购|服饰|衣服|美妆|护肤|鞋子/.test(c)) return '购物消费';
    if (/娱乐|休闲|电影|游戏|旅游/.test(c)) return '休闲娱乐';
    if (/医疗|看病|买药|医药|健康|体检/.test(c)) return '医疗保健';
    if (/学习|教育|书籍|培训|课程/.test(c)) return '学习教育';
    if (/数码|电子|手机|电脑/.test(c)) return '电子设备';
    if (/宠物|猫|狗/.test(c)) return '日用百货';
    if (/人情|红包|礼金|送礼|聚会/.test(c)) return '礼金人情';
    if (/住房|房租|水电|物业|燃气/.test(c)) return '住房物业';
    if (/通讯|话费|宽带|网费/.test(c)) return '生活缴费';
    if (/保险/.test(c)) return '保险保障';
    if (/投资|理财/.test(c)) return '投资理财';
    return (expenseCategories || []).find(x => x.name === c)?.name || '其他支出';
  }

  function refineCsvCategoryByNotes(baseCat, type, notes) {
    if (type !== 'expense' || !notes) return baseCat;
    const n = String(notes);
    if (/猫粮|狗粮|猫砂|猫条|罐头|宠物|猫抓板|化毛膏|驱虫|吊床|项圈|洗发|护发|沐浴|纸巾|抽纸|卷纸|卫生纸|湿巾|卫生巾|牙膏|牙刷|洗衣液|洗衣凝珠|洗洁精|消毒液|垃圾袋|保鲜膜/.test(n)) return '日用百货';
    if (/打车|滴滴|高德|地铁|公交|高铁|火车|机票|停车|加油/.test(n)) return '交通出行';
    if (/话费|宽带|流量|充值|水费|电费|燃气/.test(n)) return '生活缴费';
    if (/房租|物业/.test(n)) return '住房物业';
    if (/看病|医院|挂号|买药|药店|体检/.test(n)) return '医疗保健';
    if (/电影|游戏|会员|视频|VIP/.test(n)) return '休闲娱乐';
    if (/景区|门票|酒店|民宿/.test(n)) return '旅游探索';
    return baseCat;
  }

  function inferCsvAccountType(extName) {
    const s = String(extName || '');
    if (/花呗|月付|白条|信用卡|借呗|信用|贷/.test(s)) return { type: 'credit', icon: '💳' };
    if (/卡|银行|信用社|农行|工行|建行|招行|中行|交行|邮储/.test(s)) return { type: 'bank', icon: '🏦' };
    if (/微信/.test(s)) return { type: 'cash', icon: '💬' };
    if (/支付宝/.test(s)) return { type: 'cash', icon: '🟦' };
    return { type: 'cash', icon: '👛' };
  }

  function isValidExternalOrderId(id) {
    const s = String(id || '').trim();
    return s.length >= 6 && !/^x+$/i.test(s) && s !== '/';
  }

  function buildTxFingerprint(date, type, amount, notes) {
    return `${date}|${type}|${Number(amount).toFixed(2)}|${String(notes || '').trim()}`;
  }

  function decodeCsvBuffer(buf) {
    const bytes = new Uint8Array(buf);
    if (bytes.length >= 2 && bytes[0] === 0xFF && bytes[1] === 0xFE) {
      return new TextDecoder('utf-16le').decode(buf);
    }
    if (bytes.length >= 2 && bytes[0] === 0xFE && bytes[1] === 0xFF) {
      return new TextDecoder('utf-16be').decode(buf);
    }
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(buf);
    } catch (_) {
      return new TextDecoder('gb18030').decode(buf);
    }
  }

  // 纯 JS RFC 1951 DEFLATE-RAW 解压兜底（兼容 iOS < 16.4 等无 DecompressionStream 环境）
  function inflateRaw(src) {
    let pos = 0;
    let bitBuf = 0;
    let bitLen = 0;
    const out = [];

    function need(n) {
      while (bitLen < n) {
        if (pos >= src.length) throw new Error('XLSX 数据流不完整');
        bitBuf |= src[pos++] << bitLen;
        bitLen += 8;
      }
    }
    function bits(n) {
      need(n);
      const v = bitBuf & ((1 << n) - 1);
      bitBuf >>>= n;
      bitLen -= n;
      return v;
    }
    function buildTree(lengths) {
      const maxLen = Math.max(0, ...lengths);
      if (maxLen === 0) return null;
      const counts = new Int32Array(maxLen + 1);
      for (let i = 0; i < lengths.length; i++) counts[lengths[i]]++;
      counts[0] = 0;
      const offs = new Int32Array(maxLen + 1);
      for (let len = 1; len <= maxLen; len++) offs[len] = offs[len - 1] + counts[len - 1];
      const syms = new Int32Array(lengths.length);
      for (let i = 0; i < lengths.length; i++) {
        const l = lengths[i];
        if (l) syms[offs[l]++] = i;
      }
      return { counts, syms, maxLen };
    }
    function decodeSym(tree) {
      let code = 0, first = 0, index = 0;
      for (let len = 1; len <= tree.maxLen; len++) {
        code |= bits(1);
        const count = tree.counts[len];
        if (code - count < first) return tree.syms[index + (code - first)];
        index += count;
        first = (first + count) << 1;
        code <<= 1;
      }
      throw new Error('无效的 Huffman 编码');
    }

    const LEN_BASE = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
    const LEN_EXT = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
    const DIST_BASE = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
    const DIST_EXT = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
    const CL_ORDER = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];

    let fixedLit = null, fixedDist = null;
    function getFixed() {
      if (!fixedLit) {
        const ll = new Uint8Array(288);
        ll.fill(8, 0, 144); ll.fill(9, 144, 256); ll.fill(7, 256, 280); ll.fill(8, 280, 288);
        fixedLit = buildTree(ll);
        const dl = new Uint8Array(32).fill(5);
        fixedDist = buildTree(dl);
      }
      return [fixedLit, fixedDist];
    }

    let bfinal = 0;
    while (!bfinal) {
      bfinal = bits(1);
      const btype = bits(2);
      if (btype === 0) {
        bitBuf = 0; bitLen = 0;
        if (pos + 4 > src.length) throw new Error('非压缩块数据异常');
        const len = src[pos] | (src[pos + 1] << 8);
        pos += 4;
        for (let i = 0; i < len; i++) out.push(src[pos++]);
      } else if (btype === 1 || btype === 2) {
        let litTree, distTree;
        if (btype === 1) {
          [litTree, distTree] = getFixed();
        } else {
          const hlit = bits(5) + 257;
          const hdist = bits(5) + 1;
          const hclen = bits(4) + 4;
          const clLens = new Uint8Array(19);
          for (let i = 0; i < hclen; i++) clLens[CL_ORDER[i]] = bits(3);
          const clTree = buildTree(clLens);
          const lens = new Uint8Array(hlit + hdist);
          let idx = 0;
          while (idx < hlit + hdist) {
            const sym = decodeSym(clTree);
            if (sym < 16) {
              lens[idx++] = sym;
            } else {
              let rep = 0, val = 0;
              if (sym === 16) { rep = 3 + bits(2); val = lens[idx - 1]; }
              else if (sym === 17) { rep = 3 + bits(3); }
              else { rep = 11 + bits(7); }
              while (rep--) lens[idx++] = val;
            }
          }
          litTree = buildTree(lens.subarray(0, hlit));
          distTree = buildTree(lens.subarray(hlit));
        }
        while (true) {
          const sym = decodeSym(litTree);
          if (sym === 256) break;
          if (sym < 256) {
            out.push(sym);
          } else {
            const lIdx = sym - 257;
            const len = LEN_BASE[lIdx] + bits(LEN_EXT[lIdx]);
            const dIdx = decodeSym(distTree);
            const dist = DIST_BASE[dIdx] + bits(DIST_EXT[dIdx]);
            for (let i = 0; i < len; i++) out.push(out[out.length - dist]);
          }
        }
      } else {
        throw new Error('不支持的 DEFLATE 块类型');
      }
    }
    return new Uint8Array(out);
  }

  async function parseXlsxToGrid(buf) {
    const bytes = new Uint8Array(buf);
    const view = new DataView(buf);
    const decUtf8 = new TextDecoder('utf-8');
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('非有效的 XLSX/ZIP 文件');
    const cdOffset = view.getUint32(eocd + 16, true);
    const totalEntries = view.getUint16(eocd + 10, true);
    const entries = {};
    let pos = cdOffset;
    for (let idx = 0; idx < totalEntries && pos + 46 <= bytes.length; idx++) {
      if (view.getUint32(pos, true) !== 0x02014b50) break;
      const method = view.getUint16(pos + 10, true);
      const compSize = view.getUint32(pos + 20, true);
      const nameLen = view.getUint16(pos + 28, true);
      const extraLen = view.getUint16(pos + 30, true);
      const commentLen = view.getUint16(pos + 32, true);
      const localOffset = view.getUint32(pos + 42, true);
      const name = decUtf8.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
      entries[name] = { method, compSize, localOffset };
      pos += 46 + nameLen + extraLen + commentLen;
    }
    async function readEntryText(name) {
      const lowerTarget = name.toLowerCase();
      const matchedKey = entries[name] ? name : Object.keys(entries).find(k => k.toLowerCase() === lowerTarget);
      const ent = matchedKey ? entries[matchedKey] : null;
      if (!ent) return '';
      const lo = ent.localOffset;
      const fnLen = view.getUint16(lo + 26, true);
      const exLen = view.getUint16(lo + 28, true);
      const dataStart = lo + 30 + fnLen + exLen;
      const slice = bytes.subarray(dataStart, dataStart + ent.compSize);
      if (ent.method === 0) return decUtf8.decode(slice);
      if (ent.method === 8) {
        if (typeof DecompressionStream !== 'undefined') {
          const ds = new DecompressionStream('deflate-raw');
          const stream = new Blob([slice]).stream().pipeThrough(ds);
          const ab = await new Response(stream).arrayBuffer();
          return decUtf8.decode(ab);
        }
        return decUtf8.decode(inflateRaw(slice));
      }
      throw new Error('不支持的压缩方式: ' + ent.method);
    }
    const sharedXml = await readEntryText('xl/sharedStrings.xml');
    const sheetName = entries['xl/worksheets/sheet1.xml']
      ? 'xl/worksheets/sheet1.xml'
      : Object.keys(entries).find(k => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k));
    if (!sheetName) throw new Error('未在 XLSX 中找到工作表');
    const sheetXml = await readEntryText(sheetName);
    const parser = new DOMParser();
    const sharedStrings = [];
    if (sharedXml) {
      const sDoc = parser.parseFromString(sharedXml, 'application/xml');
      const sis = sDoc.getElementsByTagName('si');
      for (let i = 0; i < sis.length; i++) {
        const ts = sis[i].getElementsByTagName('t');
        let txt = '';
        for (let j = 0; j < ts.length; j++) txt += ts[j].textContent || '';
        sharedStrings.push(txt);
      }
    }
    function colRefToIdx(ref) {
      const m = String(ref || '').match(/^([A-Z]+)/i);
      if (!m) return -1;
      let n = 0;
      for (let i = 0; i < m[1].length; i++) n = n * 26 + (m[1].toUpperCase().charCodeAt(i) - 64);
      return n - 1;
    }
    const wDoc = parser.parseFromString(sheetXml, 'application/xml');
    const rowEls = wDoc.getElementsByTagName('row');
    const grid = [];
    for (let r = 0; r < rowEls.length; r++) {
      const rowArr = [];
      const cEls = rowEls[r].getElementsByTagName('c');
      for (let c = 0; c < cEls.length; c++) {
        const cell = cEls[c];
        const colIdx = colRefToIdx(cell.getAttribute('r'));
        const tAttr = cell.getAttribute('t') || '';
        let val = '';
        if (tAttr === 'inlineStr') {
          const isEl = cell.getElementsByTagName('t')[0];
          val = isEl ? (isEl.textContent || '') : '';
        } else {
          const vEl = cell.getElementsByTagName('v')[0];
          const rawV = vEl ? (vEl.textContent || '') : '';
          val = tAttr === 's' ? (sharedStrings[Number(rawV)] ?? '') : rawV;
        }
        if (colIdx >= 0) {
          while (rowArr.length <= colIdx) rowArr.push('');
          rowArr[colIdx] = String(val).trim();
        } else {
          rowArr.push(String(val).trim());
        }
      }
      if (rowArr.some(x => x !== '')) grid.push(rowArr);
    }
    return grid;
  }

  return {
    parseCsvRows,
    mapExternalCsvCategory,
    refineCsvCategoryByNotes,
    inferCsvAccountType,
    isValidExternalOrderId,
    buildTxFingerprint,
    decodeCsvBuffer,
    inflateRaw,
    parseXlsxToGrid
  };
});
