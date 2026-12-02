// @ts-nocheck
/**
 * S10: legacy AngularJS services the shell and the ported controllers inject, run WITHOUT AngularJS.
 * The service files are included verbatim (app/scripts/…), registered through a tiny module shim that records
 * `.factory/.service/.value/.constant` calls, and instantiated by a small native injector whose built-ins
 * ($rootScope, $http, $q, $timeout, $translate, …) are Angular-native implementations.
 */
/* eslint-disable */
const registry: Record<string, { kind: string; spec: any }> = {};
function moduleShim() {
  const m: any = {};
  for (const kind of ['value', 'constant', 'factory', 'service', 'provider', 'directive', 'filter', 'controller']) {
    m[kind] = (name: string, spec: any) => {
      if (kind === 'value' || kind === 'constant') {
        if (!(name in registry) || kind === 'constant') registry[name] = { kind, spec };
      } else if (kind === 'factory' || kind === 'service') {
        registry[name] = { kind, spec };
      }
      return m;
    };
  }
  m.run = () => m;
  m.config = () => m;
  return m;
}
const angular: any = { module: () => moduleShim(), extend: (d, ...s) => Object.assign(d, ...s), isArray: Array.isArray, isDefined: (v) => typeof v !== 'undefined', isString: (v) => typeof v === 'string', isObject: (v) => v !== null && typeof v === 'object', toJson: (v) => JSON.stringify(v), fromJson: (v) => (typeof v === 'string' ? JSON.parse(v) : v), element: () => ({}) };
const _ = {
  extend: (dst, ...src) => Object.assign(dst || {}, ...src),
  first: (a) => (a ? a[0] : undefined),
  contains: (a, v) => !!a && a.indexOf(v) >= 0,
};
const mifosX: any = { models: {}, services: {}, controllers: {}, filters: {}, ng: { services: moduleShim(), application: moduleShim() } };

// ---- app/scripts/models/LoggedInUser.js (verbatim) ----
(function (module) {
    mifosX.models = _.extend(module, {
        LoggedInUser: function (data) {
            this.name = data.username;
            this.userId = data.userId;
            this.userPermissions = data.userPermissions || data.permissions || [];

            this.getHomePageIdentifier = function () {
                var role = _.first(data.selectedRoles || data.roles);
                if (role.id in mifosX.models.roleMap) {
                    return mifosX.models.roleMap[role.id];
                } else {
                    return 'default';
                }
            };
        }
    });
}(mifosX.models || {}));

// ---- app/scripts/models/roleMap.js (verbatim) ----
(function (module) {
    mifosX.models = _.extend(module, {
        roleMap: {
            1: "superuser",
            2: "branchmanager",
            3: "funder"
        }
    });
}(mifosX.models || {}));

// ---- app/scripts/models/Langs.js (verbatim) ----
(function(module) {
    mifosX.models = _.extend(module, {
        Langs: [
            { "name": "English", "code": "en" },
            { "name": "Français", "code": "fr" },
            { "name": "Español", "code": "es" },
            { "name": "Português", "code": "pt" },
            { "name": "Čeština", "code": "cs" },
            { "name": "中文", "code": "zh_CN" },
            { "name": "हिंदी", "code": "hi" },
            { "name": "ქართული", "code": "ka" },
            { "name": "ພາສາລາວ", "code": "lo" },
            { "name": "tiếng Việt", "code": "vi" },
            { "name": "မြန်မာ", "code": "my_MM" },
            { "name": "ဇော်ဂျီ", "code": "my" },
            { "name": "አማርኛ", "code": "et" },
            { "name": "తెలుగు", "code": "te"}
        ]
    });
}(mifosX.models || {}));

// ---- app/scripts/modules/localstorage.js (verbatim) ----
angular.module('LocalStorageModule', [])
    // You should set a prefix to avoid overwriting any local storage variables from the rest of your app
    // e.g. angularLocalStorage.constant('prefix', 'youAppName');
    .value('prefix', 'ls')
    // Cookie options (usually in case of fallback)
    // expiry = Number of days before cookies expire // 0 = Does not expire
    // path = The web path the cookie represents
    .constant('cookie', {
        expiry: 30,
        path: '/'
    })

    .constant('notify', {
        setItem: true,
        removeItem: false
    })

    .service('localStorageService', ['$rootScope', 'prefix', 'cookie', 'notify', function ($rootScope, prefix, cookie, notify) {
        // If there is a prefix set in the config lets use that with an appended period for readability
        //var prefix = angularLocalStorage.constant;
        if (prefix.substr(-1) !== '.')
            prefix = !!prefix ? prefix + '.' : '';

        return {
            // Checks the browser to see if local storage is supported
            browserSupportsLocalStorage: function () {
                try {
                    return ('localStorage' in window && window['localStorage'] !== null);
                } catch (e) {
                    $rootScope.$broadcast('LocalStorageModule.notification.error', e.message);
                    return false;
                }
            },

            // Directly adds a value to local storage
            // If local storage is not available in the browser use cookies
            // Example use: localStorageService.addToLocalStorage('library','angular');
            addToLocalStorage: function (key, value) {
                // If this browser does not support local storage use cookies
                if (!this.browserSupportsLocalStorage()) {
                    $rootScope.$broadcast('LocalStorageModule.notification.warning', 'LOCAL_STORAGE_NOT_SUPPORTED');
                    if (notify.setItem) {
                        $rootScope.$broadcast('LocalStorageModule.notification.setitem', {
                            key: key,
                            newvalue: value,
                            storageType: 'cookie'
                        });
                    }
                    return this.addToCookies(key, value);
                }

                // Let's convert undefined values to null to get the value consistent
                if (typeof value == "undefined") {
                    value = null;
                }

                try {
                    if (angular.isObject(value) || angular.isArray(value))
                        value = angular.toJson(value);
                    localStorage.setItem(prefix + key, value);
                    if (notify.setItem) {
                        $rootScope.$broadcast('LocalStorageModule.notification.setitem', {
                            key: key,
                            newvalue: value,
                            storageType: 'localStorage'
                        });
                    }
                } catch (e) {
                    $rootScope.$broadcast('LocalStorageModule.notification.error', e.message);
                    return this.addToCookies(key, value);
                }
                return true;
            },

            // Directly get a value from local storage
            // Example use: localStorageService.getFromLocalStorage('library'); returns 'angular'
            getFromLocalStorage: function (key) {
                if (!this.browserSupportsLocalStorage()) {
                    $rootScope.$broadcast('LocalStorageModule.notification.warning', 'LOCAL_STORAGE_NOT_SUPPORTED');
                    return this.getFromCookies(key);
                }

                var item = localStorage.getItem(prefix + key);
                // angular.toJson will convert null to 'null', so a proper conversion is needed
                // FIXME not a perfect solution, since a valid 'null' string can't be stored
                if (!item || item === 'null') return null;

                if (item.charAt(0) === "{" || item.charAt(0) === "[") {
                    return angular.fromJson(item);
                }
                return item;
            },

            // Remove an item from local storage
            // Example use: localStorageService.removeFromLocalStorage('library'); removes the key/value pair of library='angular'
            removeFromLocalStorage: function (key) {
                if (!this.browserSupportsLocalStorage()) {
                    $rootScope.$broadcast('LocalStorageModule.notification.warning', 'LOCAL_STORAGE_NOT_SUPPORTED');
                    if (notify.removeItem) {
                        $rootScope.$broadcast('LocalStorageModule.notification.removeitem', {
                            key: key,
                            storageType: 'cookie'
                        });
                    }
                    return this.removeFromCookies(key);
                }

                try {
                    localStorage.removeItem(prefix + key);
                    if (notify.removeItem) {
                        $rootScope.$broadcast('LocalStorageModule.notification.removeitem', {
                            key: key,
                            storageType: 'localStorage'
                        });
                    }
                } catch (e) {
                    $rootScope.$broadcast('LocalStorageModule.notification.error', e.message);
                    return this.removeFromCookies(key);
                }
                return true;
            },

            // Return array of keys for local storage
            // Example use: var keys = localStorageService.getKeysForLocalStorage()
            getKeysFromLocalStorage: function () {
                if (!this.browserSupportsLocalStorage()) {
                    $rootScope.$broadcast('LocalStorageModule.notification.warning', 'LOCAL_STORAGE_NOT_SUPPORTED');
                    return false;
                }

                var prefixLength = prefix.length;
                var keys = [];
                for (var key in localStorage) {
                    // Only return keys that are for this app
                    if (key.substr(0, prefixLength) === prefix) {
                        try {
                            keys.push(key.substr(prefixLength));
                        } catch (e) {
                            $rootScope.$broadcast('LocalStorageModule.notification.error', e.Description);
                            return [];
                        }
                    }
                }
                return keys;
            },

            // Remove all data for this app from local storage
            // Example use: localStorageService.clearAllFromLocalStorage();
            // Should be used mostly for development purposes
            clearAllFromLocalStorage: function () {
                if (!this.browserSupportsLocalStorage()) {
                    $rootScope.$broadcast('LocalStorageModule.notification.warning', 'LOCAL_STORAGE_NOT_SUPPORTED');
                    return this.clearAllFromCookies();
                }

                var prefixLength = prefix.length;

                for (var key in localStorage) {
                    // Only remove items that are for this app
                    if (key.substr(0, prefixLength) === prefix) {
                        try {
                            this.removeFromLocalStorage(key.substr(prefixLength));
                        } catch (e) {
                            $rootScope.$broadcast('LocalStorageModule.notification.error', e.message);
                            return clearAllFromCookies();
                        }
                    }
                }
                return true;
            },

            // Checks the browser to see if cookies are supported
            browserSupportsCookies: function () {
                try {
                    return navigator.cookieEnabled ||
                        ("cookie" in document && (document.cookie.length > 0 ||
                        (document.cookie = "test").indexOf.call(document.cookie, "test") > -1));
                } catch (e) {
                    $rootScope.$broadcast('LocalStorageModule.notification.error', e.message);
                    return false;
                }
            },

            // Directly adds a value to cookies
            // Typically used as a fallback is local storage is not available in the browser
            // Example use: localStorageService.addToCookies('library','angular');
            addToCookies: function (key, value) {
                if (typeof value == "undefined")
                    return false;

                if (!this.browserSupportsCookies()) {
                    $rootScope.$broadcast('LocalStorageModule.notification.error', 'COOKIES_NOT_SUPPORTED');
                    return false;
                }

                try {
                    var expiry = '', expiryDate = new Date();
                    if (value === null) {
                        // Mark that the cookie has expired one day ago
                        expiryDate.setTime(expiryDate.getTime() + (-1 * 24 * 60 * 60 * 1000));
                        expiry = "; expires=" + expiryDate.toGMTString();
                        value = '';
                    } else if (cookie.expiry !== 0) {
                        expiryDate.setTime(expiryDate.getTime() + (cookie.expiry * 24 * 60 * 60 * 1000));
                        expiry = "; expires=" + expiryDate.toGMTString();
                    }
                    if (!!key)
                        document.cookie = prefix + key + "=" + encodeURIComponent(value) + expiry + "; path=" + cookie.path;
                } catch (e) {
                    $rootScope.$broadcast('LocalStorageModule.notification.error', e.message);
                    return false;
                }
                return true;
            },

            // Directly get a value from a cookie
            // Example use: localStorageService.getFromCookies('library'); returns 'angular'
            getFromCookies: function (key) {
                if (!this.browserSupportsCookies()) {
                    $rootScope.$broadcast('LocalStorageModule.notification.error', 'COOKIES_NOT_SUPPORTED');
                    return false;
                }

                var cookies = document.cookie.split(';');
                for (var i = 0; i < cookies.length; i++) {
                    var thisCookie = cookies[i];
                    while (thisCookie.charAt(0) == ' ')
                        thisCookie = thisCookie.substring(1, thisCookie.length);
                    if (thisCookie.indexOf(prefix + key + '=') === 0)
                        return decodeURIComponent(thisCookie.substring(prefix.length + key.length + 1, thisCookie.length));
                }
                return null;
            },

            removeFromCookies: function (key) {
                this.addToCookies(key, null);
            },

            clearAllFromCookies: function () {
                var thisCookie = null, thisKey = null;
                var prefixLength = prefix.length;
                var cookies = document.cookie.split(';');
                for (var i = 0; i < cookies.length; i++) {
                    thisCookie = cookies[i];
                    while (thisCookie.charAt(0) == ' ')
                        thisCookie = thisCookie.substring(1, thisCookie.length);
                    var key = thisCookie.substring(prefixLength, thisCookie.indexOf('='));
                    this.removeFromCookies(key);
                }
            }
        }
    }]);
// ---- app/scripts/modules/KeyboardManager.js (verbatim) ----
angular.module('frAngular', [])

    .factory('keyboardManager', ['$window', '$timeout', function ($window, $timeout) {
        var keyboardManagerService = {};

        var defaultOpt = {
            'type': 'keydown',
            'propagate': false,
            'inputDisabled': false,
            'target': $window.document,
            'keyCode': false
        };
        // Store all keyboard combination shortcuts
        keyboardManagerService.keyboardEvent = {}
        // Add a new keyboard combination shortcut
        keyboardManagerService.bind = function (label, callback, opt) {
            var fct, elt, code, k;
            // Initialize opt object
            opt = angular.extend({}, defaultOpt, opt);
            label = label.toLowerCase();
            elt = opt.target;
            if (typeof opt.target == 'string') elt = document.getElementById(opt.target);

            fct = function (e) {
                e = e || $window.event;

                // Disable event handler when focus input and textarea
                if (opt['inputDisabled']) {
                    var elt;
                    if (e.target) elt = e.target;
                    else if (e.srcElement) elt = e.srcElement;
                    if (elt.nodeType == 3) elt = elt.parentNode;
                    if (elt.tagName == 'INPUT' || elt.tagName == 'TEXTAREA') return;
                }

                // Find out which key is pressed
                if (e.keyCode) code = e.keyCode;
                else if (e.which) code = e.which;
                var character = String.fromCharCode(code).toLowerCase();

                if (code == 188) character = ","; // If the user presses , when the type is onkeydown
                if (code == 190) character = "."; // If the user presses , when the type is onkeydown

                var keys = label.split("+");
                // Key Pressed - counts the number of valid keypresses - if it is same as the number of keys, the shortcut function is invoked
                var kp = 0;
                // Work around for stupid Shift key bug created by using lowercase - as a result the shift+num combination was broken
                var shift_nums = {
                    "`": "~",
                    "1": "!",
                    "2": "@",
                    "3": "#",
                    "4": "$",
                    "5": "%",
                    "6": "^",
                    "7": "&",
                    "8": "*",
                    "9": "(",
                    "0": ")",
                    "-": "_",
                    "=": "+",
                    ";": ":",
                    "'": "\"",
                    ",": "<",
                    ".": ">",
                    "/": "?",
                    "\\": "|"
                };
                // Special Keys - and their codes
                var special_keys = {
                    'esc': 27,
                    'escape': 27,
                    'tab': 9,
                    'space': 32,
                    'return': 13,
                    'enter': 13,
                    'backspace': 8,

                    'scrolllock': 145,
                    'scroll_lock': 145,
                    'scroll': 145,
                    'capslock': 20,
                    'caps_lock': 20,
                    'caps': 20,
                    'numlock': 144,
                    'num_lock': 144,
                    'num': 144,

                    'pause': 19,
                    'break': 19,

                    'insert': 45,
                    'home': 36,
                    'delete': 46,
                    'end': 35,

                    'pageup': 33,
                    'page_up': 33,
                    'pu': 33,

                    'pagedown': 34,
                    'page_down': 34,
                    'pd': 34,

                    'left': 37,
                    'up': 38,
                    'right': 39,
                    'down': 40,

                    'f1': 112,
                    'f2': 113,
                    'f3': 114,
                    'f4': 115,
                    'f5': 116,
                    'f6': 117,
                    'f7': 118,
                    'f8': 119,
                    'f9': 120,
                    'f10': 121,
                    'f11': 122,
                    'f12': 123
                };
                // Some modifiers key
                var modifiers = {
                    shift: {
                        wanted: false,
                        pressed: e.shiftKey ? true : false
                    },
                    ctrl: {
                        wanted: false,
                        pressed: e.ctrlKey ? true : false
                    },
                    alt: {
                        wanted: false,
                        pressed: e.altKey ? true : false
                    },
                    meta: { //Meta is Mac specific
                        wanted: false,
                        pressed: e.metaKey ? true : false
                    }
                };
                // Foreach keys in label (split on +)
                for (var i = 0, l = keys.length; k = keys[i], i < l; i++) {
                    switch (k) {
                        case 'ctrl':
                        case 'control':
                            kp++;
                            modifiers.ctrl.wanted = true;
                            break;
                        case 'shift':
                        case 'alt':
                        case 'meta':
                            kp++;
                            modifiers[k].wanted = true;
                            break;
                    }

                    if (k.length > 1) { // If it is a special key
                        if (special_keys[k] == code) kp++;
                    } else if (opt['keyCode']) { // If a specific key is set into the config
                        if (opt['keyCode'] == code) kp++;
                    } else { // The special keys did not match
                        if (character == k) kp++;
                        else {
                            if (shift_nums[character] && e.shiftKey) { // Stupid Shift key bug created by using lowercase
                                character = shift_nums[character];
                                if (character == k) kp++;
                            }
                        }
                    }
                }

                if (kp == keys.length &&
                    modifiers.ctrl.pressed == modifiers.ctrl.wanted &&
                    modifiers.shift.pressed == modifiers.shift.wanted &&
                    modifiers.alt.pressed == modifiers.alt.wanted &&
                    modifiers.meta.pressed == modifiers.meta.wanted) {
                    $timeout(function () {
                        callback(e);
                    }, 1);

                    if (!opt['propagate']) { // Stop the event
                        // e.cancelBubble is supported by IE - this will kill the bubbling process.
                        e.cancelBubble = true;
                        e.returnValue = false;

                        // e.stopPropagation works in Firefox.
                        if (e.stopPropagation) {
                            e.stopPropagation();
                            e.preventDefault();
                        }
                        return false;
                    }
                }

            };
            // Store shortcut
            keyboardManagerService.keyboardEvent[label] = {
                'callback': fct,
                'target': elt,
                'event': opt['type']
            };
            //Attach the function with the event
            if (elt.addEventListener) elt.addEventListener(opt['type'], fct, false);
            else if (elt.attachEvent) elt.attachEvent('on' + opt['type'], fct);
            else elt['on' + opt['type']] = fct;
        };
        // Remove the shortcut - just specify the shortcut and I will remove the binding
        keyboardManagerService.unbind = function (label) {
            label = label.toLowerCase();
            var binding = keyboardManagerService.keyboardEvent[label];
            delete(keyboardManagerService.keyboardEvent[label])
            if (!binding) return;
            var type = binding['event'],
                elt = binding['target'],
                callback = binding['callback'];
            if (elt.detachEvent) elt.detachEvent('on' + type, callback);
            else if (elt.removeEventListener) elt.removeEventListener(type, callback, false);
            else elt['on' + type] = false;
        };
        //
        return keyboardManagerService;
    }]);

// ---- app/scripts/services/Paginator.js (verbatim) ----
(function (module) {
    mifosX.services = _.extend(module, {
        PaginatorService: function (scope, httpService) {

            this.paginate = function (fetchFunction, pageSize) {
                var paginator = {
                    hasNextVar: false,
                    next: function () {
                        if (this.hasNextVar) {
                            this.currentOffset += pageSize;
                            this._load();
                        }
                    },
                    _load: function () {
                        var self = this;
                        fetchFunction(this.currentOffset, pageSize, function (items) {
                            self.currentPageItems = items.pageItems;
                            self.hasNextVar = items.pageItems.length === pageSize;
                        });
                    },
                    hasNext: function () {
                        return this.hasNextVar;
                    },
                    previous: function () {
                        if (this.hasPrevious()) {
                            this.currentOffset -= pageSize;
                            this._load();
                        }
                    },
                    hasPrevious: function () {
                        return this.currentOffset !== 0;
                    },
                    currentPageItems: [],
                    currentOffset: 0
                };
                // Load the first page
                paginator._load();
                return paginator;
            };

        }
    });
    mifosX.ng.services.service('PaginatorService', ['$rootScope', 'HttpService', mifosX.services.PaginatorService]).run(["$log", function ($log) {
        $log.info("PaginatorService initialized");
    }]);
}(mifosX.services || {}));

// ---- app/scripts/services/SessionManager.js (verbatim) ----
(function (module) {
    mifosX.services = _.extend(module, {
        SessionManager: function (webStorage, httpService, SECURITY, resourceFactory, localStorageService) {
            var EMPTY_SESSION = {};

            this.get = function (data) {
                var isOauth = SECURITY === 'oauth';
		        var accessToken = null;
                if(isOauth){
                    accessToken = localStorageService.getFromLocalStorage("tokendetails").access_token;
                }
                if (data.shouldRenewPassword) {
                    if(isOauth){
                        httpService.setAuthorization(data.accessToken);
                    } else {
                        httpService.setAuthorization(data.base64EncodedAuthenticationKey);
                    }
                } else {
                    if(isOauth){
                        webStorage.add("sessionData", {userId: data.userId, authenticationKey: data.accessToken, userPermissions: data.permissions});
                        httpService.setAuthorization(data.accessToken, true);
                    } else {
                        webStorage.add("sessionData", {userId: data.userId, authenticationKey: data.base64EncodedAuthenticationKey, userPermissions: data.permissions});
                        httpService.setAuthorization(data.base64EncodedAuthenticationKey, false);
                    }
                    return {user: new mifosX.models.LoggedInUser(data)};
                };
            }

            this.clear = function () {
                webStorage.remove("sessionData");
                httpService.cancelAuthorization();
                return EMPTY_SESSION;
            };

            this.restore = function (handler) {
                var sessionData = webStorage.get('sessionData');
                if (sessionData !== null) {
                    var isOauth = SECURITY === 'oauth';
                    httpService.setAuthorization(sessionData.authenticationKey, isOauth);
                    resourceFactory.userResource.get({userId: sessionData.userId}, function (userData) {
                        userData.userPermissions = sessionData.userPermissions;
                        handler({user: new mifosX.models.LoggedInUser(userData)});
                    });
                } else {
                    handler(EMPTY_SESSION);
                }
            };
        }
    });
    mifosX.ng.services.service('SessionManager', [
            'webStorage',
            'HttpService',
            'SECURITY',
            'ResourceFactory',
            'localStorageService',
            mifosX.services.SessionManager
        ]).run(["$log", function ($log) {
            $log.info("SessionManager initialized");
        }]);
}(mifosX.services || {}));

// ---- app/scripts/services/UIConfigService.js (verbatim) ----
(function (module) {
    mifosX.services = _.extend(module, {

        UIConfigService: function ($q,$http,$templateCache) {
            this.appendConfigToScope = function(scope){
                var jsonData = $templateCache.get("configJsonObj");
                if(jsonData != null && jsonData != ""){
                    jsonData.then(function(data) {
                        if(data != '' && data != null && data != 'undefined'){
                            if(data.enableUIDisplayConfiguration != null && data.enableUIDisplayConfiguration == true){
                                scope.response = data;
                            }
                        }
                    })
                }
            };

            this.init  = function(scope) {
                var deferred = $q.defer();
                $http.get('scripts/config/UIconfig.json').then(function onSuccess(response) {
                    var data = response.data;
                    scope.$emit("configJsonObj",data);
                    deferred.resolve(data);
                    $templateCache.put("configJsonObj", deferred.promise);
                }).catch(function onError(errorResponse){
                    deferred.reject(errorResponse.data);
                });

            };
        }



    });

    mifosX.ng.services.service('UIConfigService', ['$q','$http','$templateCache',mifosX.services.UIConfigService]).run(["$log", function ($log) {
        $log.info("UIConfigService initialized");

    }]);

}(mifosX.services || {}));

// webstorage-configuration.js: the app sets the storage prefix to 'mifosX' (both webStorage and localStorageService).
registry['prefix'] = { kind: 'constant', spec: 'mifosX' };

export const LEGACY_MODELS = mifosX.models;

/** Instantiates the recorded legacy services; `natives` supplies everything AngularJS used to provide. */
export class NativeLegacyInjector {
  private readonly instances = new Map<string, any>();
  constructor(private readonly natives: Record<string, any>) {}

  has(name: string): boolean {
    return name in this.natives || name in registry;
  }

  get(name: string): any {
    if (name in this.natives) return this.natives[name];
    if (this.instances.has(name)) return this.instances.get(name);
    const reg = registry[name];
    if (!reg) return null;
    let value;
    if (reg.kind === 'value' || reg.kind === 'constant') {
      value = reg.spec;
    } else {
      const spec = Array.isArray(reg.spec) ? reg.spec : [reg.spec];
      const fn = spec[spec.length - 1];
      const deps = spec.slice(0, -1).map((d: string) => this.get(d));
      if (reg.kind === 'service') {
        value = Object.create(fn.prototype);
        const out = fn.apply(value, deps);
        if (out && typeof out === 'object') value = out;
      } else {
        value = fn(...deps);
      }
    }
    this.instances.set(name, value);
    return value;
  }
}
