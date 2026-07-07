(function (global) {
  var AUTH_KEY = 'guia_conconi_session';

  function normalizeCode(code) {
    return String(code || '').trim().toUpperCase();
  }

  function fetchCodigos() {
    return fetch('codigos.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('fetch_failed');
        return res.json();
      });
  }

  function isEntryValid(entry) {
    if (!entry || entry.ativo === false) return false;
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var validade = new Date(entry.validade + 'T23:59:59');
    return validade >= today;
  }

  function findEntry(data, code) {
    var normalized = normalizeCode(code);
    if (!data || !data.codigos) return null;
    return data.codigos.find(function (entry) {
      return normalizeCode(entry.codigo) === normalized;
    }) || null;
  }

  function validateCode(code) {
    return fetchCodigos().then(function (data) {
      var entry = findEntry(data, code);
      if (!entry) return { valid: false, reason: 'invalid' };
      if (entry.ativo === false) return { valid: false, reason: 'revoked' };
      if (!isEntryValid(entry)) return { valid: false, reason: 'expired' };
      return { valid: true, entry: entry };
    });
  }

  function saveSession(entry) {
    sessionStorage.setItem(AUTH_KEY, JSON.stringify({
      codigo: entry.codigo,
      aluno: entry.aluno || '',
      validade: entry.validade,
      loginAt: Date.now()
    }));
  }

  function getSession() {
    var raw = sessionStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function clearSession() {
    sessionStorage.removeItem(AUTH_KEY);
  }

  function checkAccess() {
    var session = getSession();
    if (!session) return Promise.resolve(false);
    return validateCode(session.codigo).then(function (result) {
      if (!result.valid) {
        clearSession();
        return false;
      }
      return true;
    }).catch(function () {
      clearSession();
      return false;
    });
  }

  function reasonMessage(reason) {
    if (reason === 'expired') return 'Este código expirou. Entre em contato com a Profª Joyce para renovar o acesso.';
    if (reason === 'revoked') return 'Este código foi desativado. Entre em contato com a Profª Joyce.';
    return 'Código inválido. Verifique e tente novamente.';
  }

  global.GuiaAuth = {
    AUTH_KEY: AUTH_KEY,
    normalizeCode: normalizeCode,
    fetchCodigos: fetchCodigos,
    validateCode: validateCode,
    saveSession: saveSession,
    getSession: getSession,
    clearSession: clearSession,
    checkAccess: checkAccess,
    reasonMessage: reasonMessage
  };
})(window);
