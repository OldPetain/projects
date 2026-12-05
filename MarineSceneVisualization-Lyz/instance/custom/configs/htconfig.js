window.htconfig = {
    Default: {
        toolTipDelay: 100,
        toolTipContinual: true,
        autoHideScrollBar: window.navigator.platform.indexOf('Win') > -1 || !("ontouchend" in document),
        convertURL: function (url) {
            var storagePrefix = '';
            if (/^data:/.test(url)) return url
            if (storagePrefix && url && !/^http/.test(url) && !/^https/.test(url)) {
                url = storagePrefix + '/' + url
            }
            // append timestamp
            url += (url.indexOf('?') >= 0 ? '&' : '?') + 'ts=' + Date.now();
            // append sid
            var match = window.location.href.match('sid=([0-9a-z\-]*)');
            if (match) {
                window.sid = match[1]
            }
            if (window.sid) {
                url += '&sid=' + window.sid;
            }
            return url;
        }
    },
    plants: {
        leaves: {
            ashLeaves: "assets/user/modelTest/tree/leaf/ash_color.png",
            aspenLeaves:"assets/user/modelTest/tree/leaf/ash_color.png",
            oakLeaves: "assets/user/modelTest/tree/leaf/oak_color.png",
            pineLeaves: "assets/user/modelTest/tree/leaf/pine_color.png"
        },
        textures: {
            "birch":"materials/user/modelTest/tree/birch.json",
            "oak": "materials/user/modelTest/tree/oak.json",
            "pine":  "materials/user/modelTest/tree/pine.json",
            "willow":  "materials/user/modelTest/tree/willow.json",
            "ashLeaves": {
                type: 'litePhong',
                map: "assets/user/modelTest/tree/leaf/ash_color.png",
                uvRotation: Math.PI,
            },
            "aspenLeaves": {
                type: 'litePhong',
                map: "assets/user/modelTest/tree/leaf/ash_color.png",
                uvRotation: Math.PI,
            },
            "oakLeaves": {
                type: 'litePhong',
                map: "assets/user/modelTest/tree/leaf/oak_color.png",
                uvRotation: Math.PI,
            },
            "pineLeaves": {
                type: 'litePhong',
                map: "assets/user/modelTest/tree/leaf/pine_color.png",
                uvRotation: Math.PI,
            }
        }
    },
    gisTurfURL:"libs/plugin/turf.min.js"
};