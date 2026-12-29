if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("./worker.js", { updateViaCache: "none" })
    .catch(() => {
      // The game still works online if the browser blocks storage.
    });
}
