module.exports = {
  version: "5.0",
  title: "FreeCut",
  description: "Professional-grade browser-based video editor",
  icon: "icon.png",
  menu: async (kernel, info) => {
    let installed = info.exists("app/node_modules")
    let running = info.running("start.js")
    if (installed) {
      let local = info.local("start.js")
      if (running) {
        return [{
          icon: "fa-solid fa-spin fa-circle-notch",
          text: "Running",
          href: "start.js",
        }, {
          icon: "fa-solid fa-globe",
          text: "Open Web UI",
          href: local.url,
          default: true,
          inject: [{
            src: "extension.js",
            world: "main",
            when: "start",
            frame: "self"
          }]
        }]
      } else {
        return [{
          icon: "fa-solid fa-play",
          text: "Start",
          href: "start.js",
          default: true
        }, {
          icon: "fa-solid fa-rotate",
          text: "Update",
          href: "update.js",
        }, {
          icon: "fa-solid fa-plug-circle-xmark",
          text: "Reset",
          href: "reset.js",
        }]
      }
    } else {
      return [{
        icon: "fa-solid fa-download",
        text: "Install",
        href: "install.js",
        default: true
      }]
    }
  }
}
