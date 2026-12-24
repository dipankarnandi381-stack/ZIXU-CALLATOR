# Keep Compose & coroutines metadata intact
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod
-keep class com.zixu.callator.core.** { *; }
-dontwarn java.lang.invoke.**
