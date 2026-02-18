module.exports = {
  run: [
    {
      when: "{{!exists('app/package.json')}}",
      method: "shell.run",
      params: {
        message: [
          "git clone https://github.com/walterlow/freecut.git app"
        ]
      }
    },
    {
      method: "shell.run",
      params: {
        path: "app",
        message: [
          "npm install"
        ]
      }
    }
  ]
}
