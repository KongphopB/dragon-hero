// The player's hero on the battle stage: the creator's front-view layers flattened into one 64x64 image.
//   DH.Stage.hero(look, job) -> Promise<{ img: canvas, url: data URL }>
(function (global) {
  var DH = global.DH = global.DH || {};

  function loadImg(src) {
    return new Promise(function (resolve) {
      var im = new Image();
      // art may come from the CDN and this canvas is read back (toDataURL); not on file://, where it would fail
      if (/^https?:$/.test(global.location && global.location.protocol)) im.crossOrigin = "anonymous";
      im.onload = function () { resolve(im); };
      im.onerror = function () { resolve(null); };
      im.src = src;
    });
  }

  function hero(look, job) {
    job = job || "warrior";
    return DH.AvatarColor.ready.then(function () {
      var pal = DH.Avatar.palette(look, job);
      var layers = DH.Avatar.layers(look, job).filter(function (l) { return !l.blink && DH.AvatarColor.has(l.name); });
      return Promise.all(layers.map(function (l) {
        var u = DH.Avatar.layerUrl ? DH.Avatar.layerUrl(l, pal) : DH.AvatarColor.url(l.name, pal);
        return loadImg(u).then(function (im) { return { im: im, dx: l.offsetX || 0, dy: l.offsetY || 0 }; });
      }));
    }).then(function (items) {
      var c = document.createElement("canvas");
      c.width = 64;
      c.height = 64;
      var ctx = c.getContext("2d");
      items.forEach(function (it) { if (it.im) ctx.drawImage(it.im, it.dx, it.dy); });
      return { img: c, url: c.toDataURL() };
    });
  }

  DH.Stage = DH.Stage || {};
  DH.Stage.hero = hero;
})(window);
