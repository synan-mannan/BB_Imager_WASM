import init, { OmapUsbBoot } from "./pkg/omap_usb_boot.js";

// Downloader elements
const downloadBtn = document.getElementById("downloadBtn");
const imageSourceSelect = document.getElementById("imageSource");
const availableImagesDiv = document.getElementById("availableImages");

// Flasher elements
const logEl = document.getElementById("log");
const flashBtn = document.getElementById("flashBtn");
const fileInput = document.getElementById("imageFile");
const fileNameSpan = document.getElementById("fileName");
const fileLabel = document.querySelector(".file-input-label");
const fileInfo = document.getElementById("fileInfo");

const VENDOR_ID = 0x0451;

// Sample BeagleBoard images - replace URLs with actual sources
const beagleBoardImages = {
  official: [
    {
      name: "BeagleBoard AI - Debian 12",
      size: "3.2 GB",
      url: "https://beagleboard.org/dist/beagleboard-ai/debian-12/latest.img.xz",
    },
    {
      name: "BeagleBone Black - Debian 11",
      size: "2.8 GB",
      url: "https://files.beagle.cc/file/beagleboard-public-2021/images/am335x-eMMC-flasher-debian-11.7-iot-armhf-2023-09-02-4gb.img.xz",
    },
    {
      name: "BeagleBone Green - Ubuntu 22.04",
      size: "2.5 GB",
      url: "https://files.beagle.cc/file/beagleboard-public-2021/images/am335x-debian-13.3-base-v6.18-armhf-2026-01-22-4gb.img.xz",
    },
  ],
  community: [
    {
      name: "Custom Community Build v1.0",
      size: "1.5 GB",
      url: "https://community.beagleboard.org/images/custom-v1.0.img.xz",
    },
    {
      name: "iot-gateway Edition",
      size: "1.8 GB",
      url: "https://community.beagleboard.org/images/iot-gateway.img.xz",
    },
  ],
};

// Initialize downloader
function initializeDownloader() {
  imageSourceSelect.addEventListener("change", loadAvailableImages);
  downloadBtn.addEventListener("click", downloadSelectedImage);
  loadAvailableImages();
}

function loadAvailableImages() {
  const sourceType = imageSourceSelect.value;
  const images = beagleBoardImages[sourceType] || [];

  availableImagesDiv.innerHTML = "";

  if (images.length === 0) {
    availableImagesDiv.innerHTML =
      '<p class="loading-text">No images available for this source</p>';
    return;
  }

  images.forEach((image, index) => {
    const imageItem = document.createElement("div");
    imageItem.className = "image-item";
    imageItem.innerHTML = `
      <input type="radio" name="selectedImage" value="${image.url}" ${index === 0 ? "checked" : ""} />
      <div class="image-item-info">
        <div class="image-item-name">${image.name}</div>
        <div class="image-item-size">Size: ${image.size}</div>
      </div>
    `;
    availableImagesDiv.appendChild(imageItem);
  });
}

function downloadSelectedImage() {
  const selectedRadio = document.querySelector(
    'input[name="selectedImage"]:checked',
  );

  if (!selectedRadio) {
    alert("Please select an image to download");
    return;
  }

  const imageUrl = selectedRadio.value;
  downloadBtn.disabled = true;
  downloadBtn.textContent = "⏳ Downloading...";

  // Create a temporary link and trigger download
  const link = document.createElement("a");
  link.href = imageUrl;
  link.download = imageUrl.split("/").pop();

  // Open in new tab if browser doesn't support direct download
  window.open(imageUrl, "_blank");

  downloadBtn.disabled = false;
  downloadBtn.textContent = "Download Selected";

  alert(
    "Download has been initiated. If it didn't start, please check your browser settings.",
  );
}

// Initialize downloader on page load
initializeDownloader();

// Enhanced logging with colors and timestamps
const log = (msg, type = "info") => {
  const timestamp = new Date().toLocaleTimeString();
  const logEntry = document.createElement("div");
  logEntry.className = `log-entry ${type}`;

  let icon = "ℹ️ ";
  if (type === "error") icon = "❌ ";
  if (type === "success") icon = "✅ ";
  if (type === "info") icon = "ℹ️ ";

  logEntry.textContent = `[${timestamp}] ${icon} ${msg}`;
  logEl.appendChild(logEntry);
  logEl.scrollTop = logEl.scrollHeight;
};

// File input handling

let file = null;

fileInput.addEventListener("change", (e) => {
   file = e.target.files[0];
  if (file) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
    fileNameSpan.textContent = `✓ ${file.name}`;
    fileLabel.classList.add("has-file");
    fileInfo.textContent = `File size: ${sizeMB} MB`;
    fileInfo.classList.add("active");
  }
});

flashBtn.addEventListener("click", async () => {
  flashBtn.disabled = true;
  logEl.textContent = "";

  try {
    log("Initializing WASM...");
    await init();
    const boot = new OmapUsbBoot();

    log("Requesting USB device...");
    const device = await navigator.usb.requestDevice({
      filters: [{ vendorId: VENDOR_ID }],
    });

    await device.open();
    if (!device.configuration) {
      await device.selectConfiguration(1);
    }
    await device.claimInterface(0);

    const endpointOut =
      device.configuration.interfaces[0].alternate.endpoints.find(
        (e) => e.direction === "out",
      )?.endpointNumber;

    const endpointIn =
      device.configuration.interfaces[0].alternate.endpoints.find(
        (e) => e.direction === "in",
      )?.endpointNumber;

    if (!endpointOut || !endpointIn) {
      throw new Error("USB endpoints not found");
    }

    log("USB Connected");

    // Boot command
    await device.transferOut(endpointOut, boot.boot_command());
    log("Boot command sent");

    const reader = file.stream().getReader();

    const blockSize = boot.block_size();
    let buffer = new Uint8Array(0);
    let totalSent = 0;

    log("Streaming image...");

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const tmp = new Uint8Array(buffer.length + value.length);
      tmp.set(buffer);
      tmp.set(value, buffer.length);
      buffer = tmp;

      while (buffer.length >= blockSize) {
        const chunk = buffer.slice(0, blockSize);
        buffer = buffer.slice(blockSize);

        await device.transferOut(endpointOut, chunk);
        await device.transferIn(endpointIn, 64);

        totalSent += blockSize;
      }
    }
    if (buffer.length > 0) {
      const packet = boot.raw_chunk(buffer);
      await device.transferOut(endpointOut, packet);
      await device.transferIn(endpointIn, 64);

      totalSent += buffer.length;
    }

    log("Flashing complete 🎉");
  } catch (err) {
    log("Error: " + err.message);
    console.error(err);
  } finally {
    flashBtn.disabled = false;
  }
});

function show(message, type = "info") {
  console.log(`[${type}] ${message}`);
}
