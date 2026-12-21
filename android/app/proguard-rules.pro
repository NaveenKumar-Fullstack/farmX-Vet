# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Add any project specific keep options here:

# ---- FarmX release (R8) rules ----
# Readable crash stack traces in Play Console (mapping.txt is embedded in the .aab automatically).
-keepattributes SourceFile,LineNumberTable,*Annotation*,Signature,InnerClasses,EnclosingMethod
-renamesourcefileattribute SourceFile

# App's own native modules / packages.
-keep class com.farmx.vet.** { *; }

# React Native core, Hermes, Fresco, SoLoader (JNI + reflection).
-keep class com.facebook.react.** { *; }
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.jni.** { *; }
-keep class com.facebook.soloader.** { *; }
-keep class com.facebook.imagepipeline.** { *; }
-keep class com.facebook.fbreact.** { *; }
-keep class com.facebook.yoga.** { *; }
-dontwarn com.facebook.**

# Native modules that use JNI / reflection.
-keep class com.swmansion.** { *; }
-keep class com.th3rdwave.safeareacontext.** { *; }
-keep class com.horcrux.svg.** { *; }
-keep class com.oblador.keychain.** { *; }
-keep class com.reactnative.ivpusic.imagepicker.** { *; }
-keep class com.yalantis.ucrop.** { *; }
-keep class com.reactnativecommunity.** { *; }
-keep class com.reactnativecommunity.asyncstorage.** { *; }
-dontwarn com.yalantis.ucrop.**
-dontwarn okhttp3.**
-dontwarn okio.**

