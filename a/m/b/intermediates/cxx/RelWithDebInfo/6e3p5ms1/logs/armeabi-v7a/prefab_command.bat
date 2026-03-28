@echo off
"C:\\Program Files\\Java\\jdk-17\\bin\\java" ^
  --class-path ^
  "C:\\Users\\rizki\\.gradle\\caches\\modules-2\\files-2.1\\com.google.prefab\\cli\\2.1.0\\aa32fec809c44fa531f01dcfb739b5b3304d3050\\cli-2.1.0-all.jar" ^
  com.google.prefab.cli.AppKt ^
  --build-system ^
  cmake ^
  --platform ^
  android ^
  --abi ^
  armeabi-v7a ^
  --os-version ^
  29 ^
  --stl ^
  c++_shared ^
  --ndk-version ^
  27 ^
  --output ^
  "C:\\Users\\rizki\\AppData\\Local\\Temp\\agp-prefab-staging7399228670216536506\\staged-cli-output" ^
  "C:\\Users\\rizki\\.gradle\\caches\\9.0.0\\transforms\\60ddc0473ee447078e233d10153a3638\\transformed\\react-android-0.83.2-release\\prefab" ^
  "C:\\Users\\rizki\\.gemini\\antigravity\\scratch\\pro-camera-app\\android\\app\\build\\intermediates\\cxx\\refs\\react-native-reanimated\\f4cm74q5" ^
  "C:\\Users\\rizki\\.gemini\\antigravity\\scratch\\pro-camera-app\\android\\app\\build\\intermediates\\cxx\\refs\\react-native-worklets\\4hm4y1i1" ^
  "C:\\Users\\rizki\\.gradle\\caches\\9.0.0\\transforms\\d956736c94b8ea00c5531a9891d1ab19\\transformed\\hermes-android-0.14.1-release\\prefab" ^
  "C:\\Users\\rizki\\.gradle\\caches\\9.0.0\\transforms\\83198c47a1c402754cadaa99718025d1\\transformed\\fbjni-0.7.0\\prefab"
