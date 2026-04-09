/**
 * Pinokio web extension – polyfills window.showOpenFilePicker for environments
 * where the File System Access API is blocked (third-party iframes on Linux)
 * or missing entirely (Firefox).
 *
 * Strategy: when the native picker fails, fall back to <input type="file">,
 * copy each selected file into OPFS (Origin Private File System), and return
 * real FileSystemFileHandle objects that survive IndexedDB serialization.
 */
window.$pinokio.inject({
  mount() {
    var original = typeof window.showOpenFilePicker === "function"
      ? window.showOpenFilePicker.bind(window)
      : null;

    /**
     * Copy a File into OPFS under a unique name and return the real handle.
     */
    async function copyToOpfs(file) {
      var root = await navigator.storage.getDirectory();

      // Use a dedicated directory so we don't collide with the app's own OPFS files
      var dir;
      try {
        dir = await root.getDirectoryHandle("_pinokio_imports", { create: true });
      } catch (e) {
        dir = root;
      }

      // Unique filename to avoid collisions
      var uniqueName = Date.now().toString(36) + "_" + Math.random().toString(36).slice(2) + "_" + file.name;
      // OPFS file names have a 255 char limit in some browsers
      if (uniqueName.length > 200) {
        var ext = file.name.lastIndexOf(".") !== -1 ? file.name.slice(file.name.lastIndexOf(".")) : "";
        uniqueName = uniqueName.slice(0, 200 - ext.length) + ext;
      }

      var handle = await dir.getFileHandle(uniqueName, { create: true });
      var writable = await handle.createWritable();
      await writable.write(file);
      await writable.close();
      return handle;
    }

    /**
     * Fallback picker using <input type="file">.
     * Returns real OPFS FileSystemFileHandle objects.
     */
    function fallbackPicker(options) {
      return new Promise(function (resolve, reject) {
        var input = document.createElement("input");
        input.type = "file";
        input.multiple = !!(options && options.multiple);
        input.style.display = "none";

        // Build accept string from the types option if provided
        if (options && options.types && options.types.length) {
          var exts = [];
          options.types.forEach(function (t) {
            if (t.accept) {
              Object.keys(t.accept).forEach(function (mime) {
                var list = t.accept[mime];
                if (Array.isArray(list)) {
                  list.forEach(function (ext) { exts.push(ext); });
                }
              });
            }
          });
          if (exts.length) input.accept = exts.join(",");
        }

        input.addEventListener("change", function () {
          var files = Array.from(input.files || []);
          if (input.parentNode) input.parentNode.removeChild(input);
          if (!files.length) {
            reject(new DOMException("The user aborted a request.", "AbortError"));
            return;
          }
          // Copy each file to OPFS and return real handles
          Promise.all(files.map(copyToOpfs)).then(resolve, reject);
        });

        input.addEventListener("cancel", function () {
          if (input.parentNode) input.parentNode.removeChild(input);
          reject(new DOMException("The user aborted a request.", "AbortError"));
        });

        document.body.appendChild(input);
        input.click();
      });
    }

    /**
     * Replacement showOpenFilePicker:
     * - If native API exists, try it first; on any non-cancel error, use fallback
     * - If native API is missing (Firefox), go straight to fallback
     */
    window.showOpenFilePicker = function (options) {
      if (original) {
        try {
          return original(options).catch(function (err) {
            if (err && err.name === "AbortError") throw err;
            return fallbackPicker(options);
          });
        } catch (err) {
          // Synchronous throw (some browsers do this for security errors)
          if (err && err.name === "AbortError") throw err;
          return fallbackPicker(options);
        }
      }
      return fallbackPicker(options);
    };

    // Return cleanup function
    return function () {
      if (original) {
        window.showOpenFilePicker = original;
      } else {
        delete window.showOpenFilePicker;
      }
    };
  }
});
