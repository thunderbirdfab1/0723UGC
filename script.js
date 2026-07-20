/**
 * P图工具 - 交互逻辑
 * 功能：图片上传、预览、蓝晒滤镜切换
 */

// DOM 元素
const fileInput = document.getElementById('fileInput');
const previewImage = document.getElementById('previewImage');
const previewContainer = document.getElementById('previewContainer');
const placeholder = document.getElementById('placeholder');
const imageLayer = document.getElementById('imageLayer');
const frameLayer = document.getElementById('frameLayer');
const frameImage = document.getElementById('frameImage');

// 支持的图片格式
const SUPPORTED_FORMATS = ['image/jpeg', 'image/png', 'image/webp'];

// 是否已上传图片
let imageLoaded = false;

// 蓝晒滤镜参数配置
const FILTERS = {
  none: {
    filter: 'none',
    blendMode: 'normal',
    bgColor: 'transparent'
  },
  classic: {
    filter: 'grayscale(100%) brightness(1.1) contrast(1.2)',
    blendMode: 'screen',
    bgColor: '#1a3a5c'
  },
  faded: {
    filter: 'grayscale(100%) brightness(1.3) contrast(0.9) opacity(0.85)',
    blendMode: 'screen',
    bgColor: '#2a4a6c'
  },
  contrast: {
    filter: 'grayscale(100%) brightness(1.0) contrast(1.6)',
    blendMode: 'screen',
    bgColor: '#0d2137'
  },
  soft: {
    filter: 'grayscale(100%) brightness(1.2) contrast(0.85) blur(0.5px)',
    blendMode: 'screen',
    bgColor: '#1e4264'
  }
};

// 当前选中的滤镜
let currentFilter = 'classic';
// 当前选中的边框
let currentBorder = 'none';

/**
 * 处理文件选择事件
 */
fileInput.addEventListener('change', function(event) {
  const file = event.target.files[0];

  if (!file) {
    return;
  }

  // 验证文件格式
  if (!SUPPORTED_FORMATS.includes(file.type)) {
    alert('不支持的图片格式！请选择 JPG、PNG 或 WebP 格式的图片。');
    fileInput.value = '';
    return;
  }

  loadImage(file);
});

/**
 * 加载并显示图片
 * @param {File} file - 图片文件
 */
function loadImage(file) {
  const reader = new FileReader();

  reader.onload = function(e) {
    previewImage.src = e.target.result;

    // 隐藏占位提示，显示预览容器
    placeholder.style.display = 'none';
    previewContainer.style.display = 'flex';

    // 标记图片已加载，应用当前滤镜
    imageLoaded = true;
    applyFilter(currentFilter);
  };

  reader.onerror = function() {
    alert('图片加载失败，请重试。');
  };

  reader.readAsDataURL(file);
}

/**
 * 应用指定滤镜
 * @param {string} filterKey - 滤镜键名
 */
function applyFilter(filterKey) {
  const config = FILTERS[filterKey];
  if (!config) return;

  currentFilter = filterKey;

  // 获取噪点和暗角层
  const noiseLayer = document.querySelector('.noise-layer');
  const vignetteLayer = document.querySelector('.vignette-layer');

  if (filterKey === 'none') {
    // 无滤镜：移除所有效果
    previewImage.style.filter = 'none';
    previewImage.style.mixBlendMode = 'normal';
    imageLayer.style.backgroundColor = 'transparent';
    if (noiseLayer) noiseLayer.style.opacity = '0';
    if (vignetteLayer) vignetteLayer.style.opacity = '0';
  } else {
    // 应用滤镜效果
    previewImage.style.filter = config.filter;
    previewImage.style.mixBlendMode = config.blendMode;
    imageLayer.style.backgroundColor = config.bgColor;
    if (noiseLayer) noiseLayer.style.opacity = '0.08';
    if (vignetteLayer) vignetteLayer.style.opacity = '1';
  }

  // 更新滤镜按钮选中状态
  document.querySelectorAll('.filter-item').forEach(function(btn) {
    btn.classList.toggle('active', btn.dataset.filter === filterKey);
  });
}

/**
 * 滤镜按钮点击事件
 */
document.querySelectorAll('.filter-item').forEach(function(btn) {
  btn.addEventListener('click', function() {
    if (!imageLoaded) {
      alert('请先上传一张图片');
      return;
    }
    applyFilter(this.dataset.filter);
  });
});

/**
 * 应用指定边框（图片边框）
 * @param {string} borderKey - 边框键名
 */
function applyBorder(borderKey) {
  currentBorder = borderKey;

  // 更新边框按钮选中状态
  document.querySelectorAll('.border-item').forEach(function(btn) {
    btn.classList.toggle('active', btn.dataset.border === borderKey);
  });

  // 无边框时隐藏
  if (borderKey === 'none') {
    frameLayer.style.display = 'none';
    return;
  }

  // 加载边框图片
  frameImage.src = 'images/frames/' + borderKey + '.png';
  frameLayer.style.display = 'block';

  // 初始化边框位置和大小（居中，80%宽度）
  frameImage.onload = function() {
    initFramePosition();
  };
}

/**
 * 初始化边框位置和大小
 */
function initFramePosition() {
  var containerRect = previewContainer.getBoundingClientRect();
  var containerW = containerRect.width;
  var containerH = containerRect.height;

  // 初始宽度为容器的80%
  var initW = containerW * 0.8;
  var imgRatio = frameImage.naturalHeight / frameImage.naturalWidth;
  var initH = initW * imgRatio;

  // 居中
  var initX = (containerW - initW) / 2;
  var initY = (containerH - initH) / 2;

  frameLayer.style.left = initX + 'px';
  frameLayer.style.top = initY + 'px';
  frameLayer.style.width = initW + 'px';
  frameLayer.style.height = initH + 'px';
}

/**
 * 边框按钮点击事件
 */
document.querySelectorAll('.border-item').forEach(function(btn) {
  btn.addEventListener('click', function() {
    if (!imageLoaded) {
      alert('请先上传一张图片');
      return;
    }
    applyBorder(this.dataset.border);
  });
});

// ========== 边框拖动和缩放功能 ==========

var frameState = {
  dragging: false,
  resizing: false,
  handle: null,
  startX: 0,
  startY: 0,
  frameX: 0,
  frameY: 0,
  frameW: 0,
  frameH: 0
};

/**
 * 边框拖动 - 鼠标事件
 */
frameLayer.addEventListener('mousedown', function(e) {
  if (e.target.classList.contains('frame-handle')) {
    frameState.resizing = true;
    frameState.handle = e.target.dataset.handle;
  } else {
    frameState.dragging = true;
    frameLayer.classList.add('dragging');
  }

  frameState.startX = e.clientX;
  frameState.startY = e.clientY;
  frameState.frameX = parseFloat(frameLayer.style.left) || 0;
  frameState.frameY = parseFloat(frameLayer.style.top) || 0;
  frameState.frameW = parseFloat(frameLayer.style.width) || 0;
  frameState.frameH = parseFloat(frameLayer.style.height) || 0;

  e.preventDefault();
});

document.addEventListener('mousemove', function(e) {
  if (!frameState.dragging && !frameState.resizing) return;

  var dx = e.clientX - frameState.startX;
  var dy = e.clientY - frameState.startY;

  if (frameState.dragging) {
    var newX = frameState.frameX + dx;
    var newY = frameState.frameY + dy;

    frameLayer.style.left = newX + 'px';
    frameLayer.style.top = newY + 'px';
  }

  if (frameState.resizing) {
    resizeFrame(dx, dy);
  }
});

document.addEventListener('mouseup', function() {
  if (frameState.dragging) {
    frameLayer.classList.remove('dragging');
  }
  frameState.dragging = false;
  frameState.resizing = false;
  frameState.handle = null;
});

/**
 * 边框拖动 - 触摸事件
 */
frameLayer.addEventListener('touchstart', function(e) {
  var touch = e.touches[0];
  if (e.target.classList.contains('frame-handle')) {
    frameState.resizing = true;
    frameState.handle = e.target.dataset.handle;
  } else {
    frameState.dragging = true;
    frameLayer.classList.add('dragging');
  }

  frameState.startX = touch.clientX;
  frameState.startY = touch.clientY;
  frameState.frameX = parseFloat(frameLayer.style.left) || 0;
  frameState.frameY = parseFloat(frameLayer.style.top) || 0;
  frameState.frameW = parseFloat(frameLayer.style.width) || 0;
  frameState.frameH = parseFloat(frameLayer.style.height) || 0;

  e.preventDefault();
}, { passive: false });

document.addEventListener('touchmove', function(e) {
  if (!frameState.dragging && !frameState.resizing) return;

  var touch = e.touches[0];
  var dx = touch.clientX - frameState.startX;
  var dy = touch.clientY - frameState.startY;

  if (frameState.dragging) {
    var newX = frameState.frameX + dx;
    var newY = frameState.frameY + dy;

    frameLayer.style.left = newX + 'px';
    frameLayer.style.top = newY + 'px';
  }

  if (frameState.resizing) {
    resizeFrame(dx, dy);
  }
}, { passive: false });

document.addEventListener('touchend', function() {
  if (frameState.dragging) {
    frameLayer.classList.remove('dragging');
  }
  frameState.dragging = false;
  frameState.resizing = false;
  frameState.handle = null;
});

/**
 * 调整边框大小（等比缩放）
 */
function resizeFrame(dx, dy) {
  var handle = frameState.handle;
  var minSize = 50;
  var maxSize = 2000;
  var newW = frameState.frameW;
  var newH = frameState.frameH;
  var newX = frameState.frameX;
  var newY = frameState.frameY;

  var imgRatio = frameState.frameH / frameState.frameW;

  if (handle === 'br') {
    newW = Math.max(minSize, Math.min(maxSize, frameState.frameW + dx));
    newH = newW * imgRatio;
  } else if (handle === 'bl') {
    newW = Math.max(minSize, Math.min(maxSize, frameState.frameW - dx));
    newH = newW * imgRatio;
    newX = frameState.frameX + (frameState.frameW - newW);
  } else if (handle === 'tr') {
    newW = Math.max(minSize, Math.min(maxSize, frameState.frameW + dx));
    newH = newW * imgRatio;
    newY = frameState.frameY + (frameState.frameH - newH);
  } else if (handle === 'tl') {
    newW = Math.max(minSize, Math.min(maxSize, frameState.frameW - dx));
    newH = newW * imgRatio;
    newX = frameState.frameX + (frameState.frameW - newW);
    newY = frameState.frameY + (frameState.frameH - newH);
  }

  frameLayer.style.left = newX + 'px';
  frameLayer.style.top = newY + 'px';
  frameLayer.style.width = newW + 'px';
  frameLayer.style.height = newH + 'px';
}

/**
 * 窗口大小改变时的处理
 */
window.addEventListener('resize', function() {
  // CSS 控制缩放，后续使用 Canvas 可在此处重新绘制
});

// ========== 图片调整功能 ==========

// 调整相关DOM
const rotateBtn = document.getElementById('rotateBtn');
const cropBtn = document.getElementById('cropBtn');
const cropRatioGroup = document.getElementById('cropRatioGroup');
const cropActions = document.getElementById('cropActions');
const confirmCropBtn = document.getElementById('confirmCropBtn');
const cancelCropBtn = document.getElementById('cancelCropBtn');
const cropMaskLayer = document.getElementById('cropMaskLayer');
const cropBox = document.getElementById('cropBox');

// 状态
let currentImageData = null; // 当前处理后的图片 dataURL
let originalImageData = null; // 原始上传图片 dataURL
let isCropMode = false;
let currentCropRatio = 'free';
let rotationAngle = 0; // 累计旋转角度

// 裁剪框状态
let cropState = {
  dragging: false,
  resizing: false,
  handle: null,
  startX: 0,
  startY: 0,
  boxX: 0,
  boxY: 0,
  boxW: 0,
  boxH: 0,
  imgW: 0,
  imgH: 0
};

/**
 * 旋转图片90度（顺时针）
 */
rotateBtn.addEventListener('click', function() {
  if (!imageLoaded) {
    alert('请先上传图片');
    return;
  }
  if (isCropMode) return;

  rotateImage(90);
});

/**
 * 旋转图片
 * @param {number} degrees - 旋转角度
 */
function rotateImage(degrees) {
  var img = new Image();
  img.onload = function() {
    var canvas = document.createElement('canvas');
    var ctx = canvas.getContext('2d');

    // 宽高互换
    canvas.width = img.height;
    canvas.height = img.width;

    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(degrees * Math.PI / 180);
    ctx.drawImage(img, -img.width / 2, -img.height / 2);

    currentImageData = canvas.toDataURL('image/png');
    rotationAngle = (rotationAngle + degrees) % 360;

    // 更新预览
    previewImage.src = currentImageData;
    applyFilter(currentFilter);
  };
  img.src = currentImageData || previewImage.src;
}

/**
 * 进入裁剪模式
 */
cropBtn.addEventListener('click', function() {
  if (!imageLoaded) {
    alert('请先上传图片');
    return;
  }
  if (isCropMode) return;

  enterCropMode();
});

/**
 * 进入裁剪模式
 */
function enterCropMode() {
  isCropMode = true;

  // 显示裁剪相关UI
  cropRatioGroup.style.display = 'block';
  cropActions.style.display = 'flex';
  
  // 显示裁剪遮罩层（在预览区域上方）
  cropMaskLayer.style.display = 'block';
  
  // 初始化裁剪框
  setTimeout(initCropBox, 50);
}

/**
 * 初始化裁剪框
 */
function initCropBox() {
  // 获取图片在容器中的实际位置和大小
  var imgRect = previewImage.getBoundingClientRect();
  var containerRect = previewContainer.getBoundingClientRect();
  
  // 计算图片相对于容器的偏移
  var imgOffsetX = imgRect.left - containerRect.left;
  var imgOffsetY = imgRect.top - containerRect.top;
  
  var imgW = imgRect.width;
  var imgH = imgRect.height;

  cropState.imgW = imgW;
  cropState.imgH = imgH;
  cropState.imgOffsetX = imgOffsetX;
  cropState.imgOffsetY = imgOffsetY;

  // 初始裁剪框为图片80%大小，居中
  var initW = imgW * 0.8;
  var initH = imgH * 0.8;

  // 如果有预设比例，按计算
  if (currentCropRatio !== 'free') {
    var ratioParts = currentCropRatio.split(':');
    var rw = parseInt(ratioParts[0]);
    var rh = parseInt(ratioParts[1]);
    var ratio = rw / rh;

    // 计算能容纳的最大尺寸
    if (imgW / imgH > ratio) {
      initH = imgH * 0.9;
      initW = initH * ratio;
    } else {
      initW = imgW * 0.9;
      initH = initW / ratio;
    }
  }

  var initX = imgOffsetX + (imgW - initW) / 2;
  var initY = imgOffsetY + (imgH - initH) / 2;

  cropState.boxX = initX;
  cropState.boxY = initY;
  cropState.boxW = initW;
  cropState.boxH = initH;

  updateCropBoxUI();
}

/**
 * 更新裁剪框UI
 */
function updateCropBoxUI() {
  cropBox.style.left = cropState.boxX + 'px';
  cropBox.style.top = cropState.boxY + 'px';
  cropBox.style.width = cropState.boxW + 'px';
  cropBox.style.height = cropState.boxH + 'px';
}

/**
 * 裁剪比例选择
 */
document.querySelectorAll('.btn-ratio').forEach(function(btn) {
  btn.addEventListener('click', function() {
    document.querySelectorAll('.btn-ratio').forEach(function(b) {
      b.classList.remove('active');
    });
    btn.classList.add('active');
    currentCropRatio = btn.dataset.ratio;

    // 重新初始化裁剪框
    if (isCropMode) {
      initCropBox();
    }
  });
});

/**
 * 裁剪框拖动 - 鼠标事件
 */
cropBox.addEventListener('mousedown', function(e) {
  if (e.target.classList.contains('crop-handle')) {
    // 拖动手柄
    cropState.resizing = true;
    cropState.handle = e.target.dataset.handle;
  } else {
    // 拖动整个框
    cropState.dragging = true;
  }
  cropState.startX = e.clientX;
  cropState.startY = e.clientY;
  e.preventDefault();
});

document.addEventListener('mousemove', function(e) {
  if (!cropState.dragging && !cropState.resizing) return;

  var dx = e.clientX - cropState.startX;
  var dy = e.clientY - cropState.startY;

  if (cropState.dragging) {
    // 移动裁剪框
    var newX = cropState.boxX + dx;
    var newY = cropState.boxY + dy;

    // 限制在图片范围内（考虑图片偏移）
    var minX = cropState.imgOffsetX;
    var minY = cropState.imgOffsetY;
    var maxX = cropState.imgOffsetX + cropState.imgW - cropState.boxW;
    var maxY = cropState.imgOffsetY + cropState.imgH - cropState.boxH;
    
    newX = Math.max(minX, Math.min(newX, maxX));
    newY = Math.max(minY, Math.min(newY, maxY));

    cropState.boxX = newX;
    cropState.boxY = newY;
    cropState.startX = e.clientX;
    cropState.startY = e.clientY;
  }

  if (cropState.resizing) {
    resizeCropBox(dx, dy);
    cropState.startX = e.clientX;
    cropState.startY = e.clientY;
  }

  updateCropBoxUI();
});

document.addEventListener('mouseup', function() {
  cropState.dragging = false;
  cropState.resizing = false;
  cropState.handle = null;
});

/**
 * 触摸事件支持
 */
cropBox.addEventListener('touchstart', function(e) {
  var touch = e.touches[0];
  if (e.target.classList.contains('crop-handle')) {
    cropState.resizing = true;
    cropState.handle = e.target.dataset.handle;
  } else {
    cropState.dragging = true;
  }
  cropState.startX = touch.clientX;
  cropState.startY = touch.clientY;
  e.preventDefault();
}, { passive: false });

document.addEventListener('touchmove', function(e) {
  if (!cropState.dragging && !cropState.resizing) return;

  var touch = e.touches[0];
  var dx = touch.clientX - cropState.startX;
  var dy = touch.clientY - cropState.startY;

  if (cropState.dragging) {
    var newX = cropState.boxX + dx;
    var newY = cropState.boxY + dy;
    
    // 限制在图片范围内（考虑图片偏移）
    var minX = cropState.imgOffsetX;
    var minY = cropState.imgOffsetY;
    var maxX = cropState.imgOffsetX + cropState.imgW - cropState.boxW;
    var maxY = cropState.imgOffsetY + cropState.imgH - cropState.boxH;
    
    newX = Math.max(minX, Math.min(newX, maxX));
    newY = Math.max(minY, Math.min(newY, maxY));
    
    cropState.boxX = newX;
    cropState.boxY = newY;
    cropState.startX = touch.clientX;
    cropState.startY = touch.clientY;
  }

  if (cropState.resizing) {
    resizeCropBox(dx, dy);
    cropState.startX = touch.clientX;
    cropState.startY = touch.clientY;
  }

  updateCropBoxUI();
}, { passive: false });

document.addEventListener('touchend', function() {
  cropState.dragging = false;
  cropState.resizing = false;
  cropState.handle = null;
});

/**
 * 调整裁剪框大小
 */
function resizeCropBox(dx, dy) {
  var handle = cropState.handle;
  var minSize = 30;
  var newX = cropState.boxX;
  var newY = cropState.boxY;
  var newW = cropState.boxW;
  var newH = cropState.boxH;

  // 图片边界
  var imgLeft = cropState.imgOffsetX;
  var imgTop = cropState.imgOffsetY;
  var imgRight = imgLeft + cropState.imgW;
  var imgBottom = imgTop + cropState.imgH;

  if (handle === 'br') {
    newW = Math.max(minSize, cropState.boxW + dx);
    newH = currentCropRatio === 'free' ? Math.max(minSize, cropState.boxH + dy) : newW / getRatioValue();
  } else if (handle === 'bl') {
    newW = Math.max(minSize, cropState.boxW - dx);
    newH = currentCropRatio === 'free' ? Math.max(minSize, cropState.boxH + dy) : newW / getRatioValue();
    newX = cropState.boxX + (cropState.boxW - newW);
  } else if (handle === 'tr') {
    newW = Math.max(minSize, cropState.boxW + dx);
    newH = currentCropRatio === 'free' ? Math.max(minSize, cropState.boxH - dy) : newW / getRatioValue();
    newY = cropState.boxY + (cropState.boxH - newH);
  } else if (handle === 'tl') {
    newW = Math.max(minSize, cropState.boxW - dx);
    newH = currentCropRatio === 'free' ? Math.max(minSize, cropState.boxH - dy) : newW / getRatioValue();
    newX = cropState.boxX + (cropState.boxW - newW);
    newY = cropState.boxY + (cropState.boxH - newH);
  } else if (handle === 'r') {
    newW = Math.max(minSize, cropState.boxW + dx);
    newH = currentCropRatio === 'free' ? cropState.boxH : newW / getRatioValue();
  } else if (handle === 'l') {
    newW = Math.max(minSize, cropState.boxW - dx);
    newH = currentCropRatio === 'free' ? cropState.boxH : newW / getRatioValue();
    newX = cropState.boxX + (cropState.boxW - newW);
  } else if (handle === 'b') {
    newH = Math.max(minSize, cropState.boxH + dy);
    newW = currentCropRatio === 'free' ? cropState.boxW : newH * getRatioValue();
  } else if (handle === 't') {
    newH = Math.max(minSize, cropState.boxH - dy);
    newW = currentCropRatio === 'free' ? cropState.boxW : newH * getRatioValue();
    newY = cropState.boxY + (cropState.boxH - newH);
  }

  // 限制不超出图片边界
  if (newX < imgLeft) { newW -= (imgLeft - newX); newX = imgLeft; }
  if (newY < imgTop) { newH -= (imgTop - newY); newY = imgTop; }
  if (newX + newW > imgRight) { newW = imgRight - newX; }
  if (newY + newH > imgBottom) { newH = imgBottom - newY; }

  cropState.boxX = newX;
  cropState.boxY = newY;
  cropState.boxW = newW;
  cropState.boxH = newH;
}

/**
 * 获取当前比例值
 */
function getRatioValue() {
  if (currentCropRatio === 'free') return 1;
  var parts = currentCropRatio.split(':');
  return parseInt(parts[0]) / parseInt(parts[1]);
}

/**
 * 确认裁剪
 */
confirmCropBtn.addEventListener('click', function() {
  if (!isCropMode) return;

  // 计算裁剪区域相对于原始图片的坐标
  var imgNaturalW = previewImage.naturalWidth;
  var imgNaturalH = previewImage.naturalHeight;
  var displayW = previewImage.offsetWidth;
  var displayH = previewImage.offsetHeight;

  var scaleX = imgNaturalW / displayW;
  var scaleY = imgNaturalH / displayH;

  // 裁剪框位置是相对于容器的，需要减去图片偏移得到相对于图片的坐标
  var cropX = cropState.boxX - cropState.imgOffsetX;
  var cropY = cropState.boxY - cropState.imgOffsetY;

  var sx = Math.round(cropX * scaleX);
  var sy = Math.round(cropY * scaleY);
  var sw = Math.round(cropState.boxW * scaleX);
  var sh = Math.round(cropState.boxH * scaleY);

  // 获取当前边框位置（相对于容器）
  var frameX = parseFloat(frameLayer.style.left) || 0;
  var frameY = parseFloat(frameLayer.style.top) || 0;
  var frameW = parseFloat(frameLayer.style.width) || 0;
  var frameH = parseFloat(frameLayer.style.height) || 0;

  // 使用Canvas裁剪
  var img = new Image();
  img.onload = function() {
    var canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

    currentImageData = canvas.toDataURL('image/png');

    // 退出裁剪模式
    exitCropMode();

    // 更新预览
    previewImage.src = currentImageData;
    applyFilter(currentFilter);
    
    // 计算边框在新图片上的位置（保持视觉效果）
    if (currentBorder !== 'none') {
      setTimeout(function() {
        // 获取裁剪后的图片显示尺寸
        var newDisplayW = previewImage.offsetWidth;
        var newDisplayH = previewImage.offsetHeight;
        
        // 计算缩放比例（裁剪区域被放大到新显示尺寸）
        var scale = newDisplayW / cropState.boxW;
        
        // 计算边框相对于裁剪框的偏移
        var offsetX = frameX - cropState.boxX;
        var offsetY = frameY - cropState.boxY;
        
        // 应用缩放比例到位置和尺寸
        var newFrameX = offsetX * scale;
        var newFrameY = offsetY * scale;
        var newFrameW = frameW * scale;
        var newFrameH = frameH * scale;
        
        // 应用新的边框位置和尺寸
        frameLayer.style.left = newFrameX + 'px';
        frameLayer.style.top = newFrameY + 'px';
        frameLayer.style.width = newFrameW + 'px';
        frameLayer.style.height = newFrameH + 'px';
      }, 100);
    }
    
    // 更新贴纸坐标（裁剪后重新计算相对位置）
    if (stickerInstances.length > 0) {
      setTimeout(function() {
        // 计算裁剪区域相对于原图的百分比
        var cropXPercent = cropX / displayW;
        var cropYPercent = cropY / displayH;
        var cropWPercent = cropState.boxW / displayW;
        var cropHPercent = cropState.boxH / displayH;
        
        // 更新每个贴纸的坐标
        stickerInstances.forEach(function(sticker) {
          // 将贴纸在原图上的百分比坐标转换为相对于裁剪区域的百分比
          sticker.x = (sticker.x - cropXPercent) / cropWPercent;
          sticker.y = (sticker.y - cropYPercent) / cropHPercent;
          // 贴纸宽度也需要相对于新的图片宽度
          sticker.width = sticker.width / cropWPercent;
          
          // 更新DOM位置
          updateStickerPosition(sticker);
        });
      }, 100);
    }
  };
  img.src = currentImageData || previewImage.src;
});

/**
 * 取消裁剪
 */
cancelCropBtn.addEventListener('click', function() {
  exitCropMode();
});

/**
 * 退出裁剪模式
 */
function exitCropMode() {
  isCropMode = false;
  cropRatioGroup.style.display = 'none';
  cropActions.style.display = 'none';
  cropMaskLayer.style.display = 'none';
  currentCropRatio = 'free';

  // 恢复边框层显示（如果之前有边框）
  if (currentBorder !== 'none') {
    frameLayer.style.display = 'block';
  }

  // 重置比例按钮
  document.querySelectorAll('.btn-ratio').forEach(function(b) {
    b.classList.remove('active');
  });
  document.querySelector('.btn-ratio[data-ratio="free"]').classList.add('active');
}

/**
 * 更新loadImage函数，保存原始图片数据
 */
var originalLoadImage = loadImage;
loadImage = function(file) {
  var reader = new FileReader();
  reader.onload = function(e) {
    originalImageData = e.target.result;
    currentImageData = e.target.result;
    rotationAngle = 0;

    previewImage.src = e.target.result;
    placeholder.style.display = 'none';
    previewContainer.style.display = 'flex';
    imageLoaded = true;
    applyFilter(currentFilter);
  };
  reader.onerror = function() {
    alert('图片加载失败，请重试。');
  };
  reader.readAsDataURL(file);
};

// ========== 贴纸功能 ==========

// 贴纸数据
const STICKERS = [
  { id: 'branch1', src: 'images/stickers/branch1.png', cat: 'branch' },
  { id: 'branch2', src: 'images/stickers/branch2.png', cat: 'branch' },
  { id: 'branch3', src: 'images/stickers/branch3.png', cat: 'branch' },
  { id: 'flower1', src: 'images/stickers/flower1.png', cat: 'flower' },
  { id: 'flower2', src: 'images/stickers/flower2.png', cat: 'flower' },
  { id: 'leaf1', src: 'images/stickers/leaf1.png', cat: 'leaf' },
  { id: 'leaf2', src: 'images/stickers/leaf2.png', cat: 'leaf' },
  { id: 'leaf3', src: 'images/stickers/leaf3.png', cat: 'leaf' },
  { id: 'leaf4', src: 'images/stickers/leaf4.png', cat: 'leaf' },
  { id: 'leaves1', src: 'images/stickers/leaves1.png', cat: 'leaf' },
  { id: 'leaves2', src: 'images/stickers/leaves2.png', cat: 'leaf' },
  { id: 'maple1', src: 'images/stickers/maple1.png', cat: 'maple' },
  { id: 'maple2', src: 'images/stickers/maple2.png', cat: 'maple' },
  { id: 'paper1', src: 'images/stickers/paper1.png', cat: 'paper' },
  { id: 'paper2', src: 'images/stickers/paper2.png', cat: 'paper' },
  { id: 'snow1', src: 'images/stickers/snow1.png', cat: 'snow' },
  { id: 'snow2', src: 'images/stickers/snow2.png', cat: 'snow' }
];

// 贴纸实例数组
let stickerInstances = [];
let selectedStickerId = null;
let stickerIdCounter = 0;

// 贴纸层DOM
const stickerLayer = document.getElementById('stickerLayer');
const stickerGrid = document.getElementById('stickerGrid');

// 初始化贴纸面板
function initStickerPanel() {
  renderStickerGrid('all');
  
  // 分类按钮事件
  document.querySelectorAll('.btn-cat').forEach(function(btn) {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.btn-cat').forEach(function(b) {
        b.classList.remove('active');
      });
      btn.classList.add('active');
      renderStickerGrid(btn.dataset.cat);
    });
  });
}

// 渲染贴纸网格
function renderStickerGrid(category) {
  stickerGrid.innerHTML = '';
  
  const filtered = category === 'all' 
    ? STICKERS 
    : STICKERS.filter(function(s) { return s.cat === category; });
  
  filtered.forEach(function(sticker) {
    const item = document.createElement('div');
    item.className = 'sticker-item';
    item.innerHTML = '<img src="' + sticker.src + '" alt="' + sticker.id + '">';
    item.addEventListener('click', function() {
      if (!imageLoaded) {
        alert('请先上传图片');
        return;
      }
      addStickerInstance(sticker);
    });
    stickerGrid.appendChild(item);
  });
}

// 添加贴纸实例
function addStickerInstance(sticker) {
  const instanceId = 'sticker_' + (++stickerIdCounter);
  
  // 先加载图片获取宽高比
  const img = new Image();
  img.onload = function() {
    const aspectRatio = img.naturalWidth / img.naturalHeight;
    
    const instance = {
      id: instanceId,
      src: sticker.src,
      x: 0.5,
      y: 0.5,
      width: 0.2,
      aspectRatio: aspectRatio,
      rotation: 0
    };
    
    stickerInstances.push(instance);
    renderStickerInstance(instance);
    selectSticker(instanceId);
  };
  img.src = sticker.src;
}

// 渲染贴纸实例到DOM
function renderStickerInstance(instance) {
  const imgRect = previewImage.getBoundingClientRect();
  const containerRect = previewContainer.getBoundingClientRect();
  
  const imgOffsetX = imgRect.left - containerRect.left;
  const imgOffsetY = imgRect.top - containerRect.top;
  const imgW = imgRect.width;
  const imgH = imgRect.height;
  
  // 计算像素位置和尺寸
  const pixelWidth = instance.width * imgW;
  const pixelHeight = pixelWidth / instance.aspectRatio;
  const pixelX = imgOffsetX + instance.x * imgW - pixelWidth / 2;
  const pixelY = imgOffsetY + instance.y * imgH - pixelHeight / 2;
  
  const el = document.createElement('div');
  el.className = 'sticker-instance';
  el.dataset.id = instance.id;
  el.style.left = pixelX + 'px';
  el.style.top = pixelY + 'px';
  el.style.width = pixelWidth + 'px';
  el.style.height = pixelHeight + 'px';
  el.style.transform = 'rotate(' + instance.rotation + 'deg)';
  
  el.innerHTML = 
    '<img src="' + instance.src + '" alt="sticker">' +
    '<div class="sticker-controls">' +
      '<div class="sticker-scale-handle tl" data-handle="tl"></div>' +
      '<div class="sticker-scale-handle tr" data-handle="tr"></div>' +
      '<div class="sticker-scale-handle bl" data-handle="bl"></div>' +
      '<div class="sticker-scale-handle br" data-handle="br"></div>' +
      '<div class="sticker-rotate-handle"></div>' +
      '<button class="sticker-delete-btn">×</button>' +
    '</div>';
  
  // 点击选中
  el.addEventListener('mousedown', function(e) {
    if (e.target.classList.contains('sticker-delete-btn')) {
      deleteSticker(instance.id);
      return;
    }
    selectSticker(instance.id);
    e.stopPropagation();
  });
  
  // 拖动
  el.addEventListener('mousedown', function(e) {
    if (e.target.classList.contains('sticker-scale-handle') || 
        e.target.classList.contains('sticker-rotate-handle') ||
        e.target.classList.contains('sticker-delete-btn')) {
      return;
    }
    startStickerDrag(instance.id, e);
  });
  
  // 缩放
  el.querySelectorAll('.sticker-scale-handle').forEach(function(handle) {
    handle.addEventListener('mousedown', function(e) {
      startStickerScale(instance.id, handle.dataset.handle, e);
      e.stopPropagation();
    });
  });
  
  // 旋转
  el.querySelector('.sticker-rotate-handle').addEventListener('mousedown', function(e) {
    startStickerRotate(instance.id, e);
    e.stopPropagation();
  });
  
  stickerLayer.appendChild(el);
}

// 选中贴纸
function selectSticker(id) {
  selectedStickerId = id;
  document.querySelectorAll('.sticker-instance').forEach(function(el) {
    el.classList.toggle('selected', el.dataset.id === id);
  });
}

// 取消选中
function deselectSticker() {
  selectedStickerId = null;
  document.querySelectorAll('.sticker-instance').forEach(function(el) {
    el.classList.remove('selected');
  });
}

// 删除贴纸
function deleteSticker(id) {
  stickerInstances = stickerInstances.filter(function(s) { return s.id !== id; });
  const el = document.querySelector('.sticker-instance[data-id="' + id + '"]');
  if (el) el.remove();
  if (selectedStickerId === id) selectedStickerId = null;
}

// 贴纸拖动
let stickerDragState = null;

function startStickerDrag(id, e) {
  const instance = stickerInstances.find(function(s) { return s.id === id; });
  if (!instance) return;
  
  const imgRect = previewImage.getBoundingClientRect();
  const containerRect = previewContainer.getBoundingClientRect();
  
  stickerDragState = {
    id: id,
    type: 'drag',
    startX: e.clientX,
    startY: e.clientY,
    startInstanceX: instance.x,
    startInstanceY: instance.y,
    imgOffsetX: imgRect.left - containerRect.left,
    imgOffsetY: imgRect.top - containerRect.top,
    imgW: imgRect.width,
    imgH: imgRect.height
  };
  
  e.preventDefault();
}

// 贴纸缩放
function startStickerScale(id, handle, e) {
  const instance = stickerInstances.find(function(s) { return s.id === id; });
  if (!instance) return;
  
  const imgRect = previewImage.getBoundingClientRect();
  const containerRect = previewContainer.getBoundingClientRect();
  
  stickerDragState = {
    id: id,
    type: 'scale',
    handle: handle,
    startX: e.clientX,
    startY: e.clientY,
    startWidth: instance.width,
    imgOffsetX: imgRect.left - containerRect.left,
    imgOffsetY: imgRect.top - containerRect.top,
    imgW: imgRect.width,
    imgH: imgRect.height
  };
  
  e.preventDefault();
}

// 贴纸旋转
function startStickerRotate(id, e) {
  const instance = stickerInstances.find(function(s) { return s.id === id; });
  if (!instance) return;
  
  const el = document.querySelector('.sticker-instance[data-id="' + id + '"]');
  const rect = el.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  
  stickerDragState = {
    id: id,
    type: 'rotate',
    centerX: centerX,
    centerY: centerY,
    startAngle: Math.atan2(e.clientY - centerY, e.clientX - centerX),
    startRotation: instance.rotation
  };
  
  e.preventDefault();
}

// 全局鼠标移动和释放
document.addEventListener('mousemove', function(e) {
  if (!stickerDragState) return;
  
  const instance = stickerInstances.find(function(s) { return s.id === stickerDragState.id; });
  if (!instance) return;
  
  if (stickerDragState.type === 'drag') {
    const dx = e.clientX - stickerDragState.startX;
    const dy = e.clientY - stickerDragState.startY;
    
    instance.x = stickerDragState.startInstanceX + dx / stickerDragState.imgW;
    instance.y = stickerDragState.startInstanceY + dy / stickerDragState.imgH;
    
    updateStickerPosition(instance);
  }
  
  if (stickerDragState.type === 'scale') {
    const dx = e.clientX - stickerDragState.startX;
    const dy = e.clientY - stickerDragState.startY;
    const delta = (dx + dy) / 2;
    
    const newWidth = stickerDragState.startWidth + delta / stickerDragState.imgW;
    instance.width = Math.max(0.05, Math.min(1, newWidth));
    
    updateStickerPosition(instance);
  }
  
  if (stickerDragState.type === 'rotate') {
    const angle = Math.atan2(e.clientY - stickerDragState.centerY, e.clientX - stickerDragState.centerX);
    const deltaAngle = (angle - stickerDragState.startAngle) * 180 / Math.PI;
    
    instance.rotation = stickerDragState.startRotation + deltaAngle;
    
    updateStickerPosition(instance);
  }
});

document.addEventListener('mouseup', function() {
  stickerDragState = null;
});

// 更新贴纸位置
function updateStickerPosition(instance) {
  const el = document.querySelector('.sticker-instance[data-id="' + instance.id + '"]');
  if (!el) return;
  
  const imgRect = previewImage.getBoundingClientRect();
  const containerRect = previewContainer.getBoundingClientRect();
  
  const imgOffsetX = imgRect.left - containerRect.left;
  const imgOffsetY = imgRect.top - containerRect.top;
  const imgW = imgRect.width;
  const imgH = imgRect.height;
  
  const pixelWidth = instance.width * imgW;
  const pixelHeight = pixelWidth / instance.aspectRatio;
  const pixelX = imgOffsetX + instance.x * imgW - pixelWidth / 2;
  const pixelY = imgOffsetY + instance.y * imgH - pixelHeight / 2;
  
  el.style.left = pixelX + 'px';
  el.style.top = pixelY + 'px';
  el.style.width = pixelWidth + 'px';
  el.style.height = pixelHeight + 'px';
  el.style.transform = 'rotate(' + instance.rotation + 'deg)';
}

// 点击空白区域取消选中
previewContainer.addEventListener('mousedown', function(e) {
  if (e.target === previewContainer || e.target === stickerLayer) {
    deselectSticker();
  }
});

// 初始化贴纸面板
initStickerPanel();

// ========== 合并图层功能 ==========

const mergeBtn = document.getElementById('mergeBtn');
const exportBtn = document.getElementById('exportBtn');

/**
 * 将当前画面渲染到Canvas（不含滤镜CSS效果，纯图层合成）
 * @param {Function} callback - 接收 canvas 的回调
 */
function renderToCanvas(callback) {
  var img = new Image();
  img.onload = function() {
    var canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    var ctx = canvas.getContext('2d');

    // 绘制底图（不带CSS滤镜，滤镜由CSS层实时显示）
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    var displayW = previewImage.offsetWidth;
    var displayH = previewImage.offsetHeight;
    var scaleX = canvas.width / displayW;
    var scaleY = canvas.height / displayH;

    // 绘制贴纸
    var drawStickerPromises = stickerInstances.map(function(sticker) {
      return new Promise(function(resolve) {
        var stickerImg = new Image();
        stickerImg.onload = function() {
          var pixelWidth = sticker.width * displayW;
          var pixelHeight = pixelWidth / sticker.aspectRatio;

          ctx.save();
          ctx.translate(
            (sticker.x * displayW) * scaleX,
            (sticker.y * displayH) * scaleY
          );
          ctx.rotate(sticker.rotation * Math.PI / 180);
          ctx.drawImage(
            stickerImg,
            -(pixelWidth * scaleX) / 2,
            -(pixelHeight * scaleY) / 2,
            pixelWidth * scaleX,
            pixelHeight * scaleY
          );
          ctx.restore();
          resolve();
        };
        stickerImg.onerror = function() { resolve(); };
        stickerImg.src = sticker.src;
      });
    });

    Promise.all(drawStickerPromises).then(function() {
      // 绘制边框
      if (currentBorder !== 'none' && frameLayer.style.display !== 'none') {
        return new Promise(function(resolve) {
          var borderImg = new Image();
          borderImg.onload = function() {
            var frameX = parseFloat(frameLayer.style.left) || 0;
            var frameY = parseFloat(frameLayer.style.top) || 0;
            var frameW = parseFloat(frameLayer.style.width) || 0;
            var frameH = parseFloat(frameLayer.style.height) || 0;

            ctx.drawImage(
              borderImg,
              frameX * scaleX,
              frameY * scaleY,
              frameW * scaleX,
              frameH * scaleY
            );
            resolve();
          };
          borderImg.onerror = function() { resolve(); };
          borderImg.src = frameImage.src;
        });
      }
    }).then(function() {
      callback(canvas);
    });
  };
  img.src = currentImageData || previewImage.src;
}

/**
 * 合并图层：将贴纸+边框烘焙到底图，清空贴纸，切换到无滤镜
 */
mergeBtn.addEventListener('click', function() {
  if (!imageLoaded) {
    alert('请先上传图片');
    return;
  }

  renderToCanvas(function(canvas) {
    // 导出合并后的图片
    currentImageData = canvas.toDataURL('image/png');
    previewImage.src = currentImageData;

    // 清空贴纸
    stickerInstances = [];
    stickerLayer.innerHTML = '';
    selectedStickerId = null;

    // 隐藏边框（已合并到图片中）
    frameLayer.style.display = 'none';
    currentBorder = 'none';
    document.querySelectorAll('.border-item').forEach(function(btn) {
      btn.classList.toggle('active', btn.dataset.border === 'none');
    });

    // 切换到无滤镜，避免滤镜重复叠加
    applyFilter('none');
  });
});

/**
 * 导出图片：将当前完整效果（含滤镜）渲染并下载
 */
exportBtn.addEventListener('click', function() {
  if (!imageLoaded) {
    alert('请先上传图片');
    return;
  }

  renderToCanvas(function(baseCanvas) {
    var exportCanvas = document.createElement('canvas');
    exportCanvas.width = baseCanvas.width;
    exportCanvas.height = baseCanvas.height;
    var ctx = exportCanvas.getContext('2d');

    var filterConfig = FILTERS[currentFilter];

    if (currentFilter !== 'none') {
      // 绘制滤镜背景色
      ctx.fillStyle = filterConfig.bgColor;
      ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

      // 用滤镜绘制底图
      ctx.filter = filterConfig.filter;
      ctx.globalCompositeOperation = filterConfig.blendMode === 'screen' ? 'screen' : 'source-over';
      ctx.drawImage(baseCanvas, 0, 0);

      // 重置
      ctx.filter = 'none';
      ctx.globalCompositeOperation = 'source-over';
    } else {
      // 无滤镜，直接绘制
      ctx.drawImage(baseCanvas, 0, 0);
    }

    // 添加水印
    var watermarkColor = document.querySelector('input[name="watermarkColor"]:checked').value;
    var watermarkText = 'P图工具 · ' + new Date().toLocaleDateString('zh-CN');
    
    ctx.save();
    ctx.font = Math.max(16, exportCanvas.width * 0.02) + 'px Arial';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    
    // 根据选择的颜色设置水印颜色
    if (watermarkColor === 'white') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    } else if (watermarkColor === 'black') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    } else if (watermarkColor === 'blue') {
      ctx.fillStyle = 'rgba(22, 119, 255, 0.5)';
    }
    
    ctx.fillText(watermarkText, exportCanvas.width - 20, exportCanvas.height - 20);
    ctx.restore();

    // 触发下载
    var link = document.createElement('a');
    link.download = 'edited-image-' + Date.now() + '.png';
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
    
    // 显示导出成功弹窗
    showExportModal();
  });
});

// ========== 导出成功弹窗功能 ==========

/**
 * 显示导出成功弹窗
 */
function showExportModal() {
  var modal = document.getElementById('exportModal');
  modal.classList.add('show');
}

/**
 * 关闭导出成功弹窗
 */
function closeExportModal() {
  var modal = document.getElementById('exportModal');
  modal.classList.remove('show');
}

/**
 * 打开 Discord 链接
 */
function openDiscord() {
  // Discord 邀请链接（需要替换为实际链接）
  var discordUrl = 'https://discord.gg/your-invite-code';
  window.open(discordUrl, '_blank');
  closeExportModal();
}

// 点击遮罩层关闭弹窗
document.getElementById('exportModal').addEventListener('click', function(e) {
  if (e.target === this) {
    closeExportModal();
  }
});
