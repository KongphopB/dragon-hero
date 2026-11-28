// The player's hero on the battle stage: the creator's front-view layers flattened into one 64x64 image.
//   DH.Stage.hero(look, job) -> Promise<{ img: canvas, url: data URL }>
(function (global) {
  var DH = global.DH = global.DH || {};

  function loadImg(src) {
    return new Promise(function (resolve) {
      var im = new Image();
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
      return Promise.all(layers.map(function (l) { return loadImg(DH.AvatarColor.url(l.name, pal)); }));
    }).then(function (imgs) {
      var c = document.createElement("canvas");
      c.width = 64;
      c.height = 64;
      var ctx = c.getContext("2d");
      imgs.forEach(function (im) { if (im) ctx.drawImage(im, 0, 0); });
      return { img: c, url: c.toDataURL() };
    });
  }

  DH.Stage = DH.Stage || {};
  DH.Stage.hero = hero;
})(window);
