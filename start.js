module.exports = {
  daemon: true,
  run: [
    {
      method: "shell.run",
      params: {
        path: "app",
        message: [
          "npm run dev -- --port 5173"
        ],
        on: [{
          event: "/(http:\\/\\/localhost:[0-9]+)/",
          done: true
        }]
      }
    },
    {
      method: "local.set",
      params: {
        url: "{{input.event[1]}}"
      }
    },
    {
      method: "shell.run",
      params: {
        message: "{{platform === 'win32' ? 'start \"\" \"' + local.url + '\"' : platform === 'darwin' ? 'open \"' + local.url + '\"' : 'xdg-open \"' + local.url + '\"'}}"
      }
    }
  ]
}
