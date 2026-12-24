import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileCode2,
  FolderOpen,
} from 'lucide-react';
import appBuildGradle from '../../ZIXU-CALLATOR/src/app/build.gradle.kts?raw';
import mathEngineKt from '../../ZIXU-CALLATOR/src/app/src/main/java/com/zixu/callator/core/math/MathExpressionEngine.kt?raw';
import manifestXml from '../../ZIXU-CALLATOR/src/app/src/main/AndroidManifest.xml?raw';
import workflowYml from '../../ZIXU-CALLATOR/src/.github/workflows/android-build.yml?raw';
import readmeMd from '../../ZIXU-CALLATOR/README.md?raw';

interface SourceFileEntry {
  id: string;
  path: string;
  content: string;
}

const SOURCE_FILES: SourceFileEntry[] = [
  { id: 'gradle', path: 'src/app/build.gradle.kts', content: appBuildGradle },
  {
    id: 'engine',
    path: 'src/app/src/main/java/com/zixu/callator/core/math/MathExpressionEngine.kt',
    content: mathEngineKt,
  },
  { id: 'manifest', path: 'src/app/src/main/AndroidManifest.xml', content: manifestXml },
  { id: 'ci', path: 'src/.github/workflows/android-build.yml', content: workflowYml },
  { id: 'readme', path: 'README.md', content: readmeMd },
];

const BUILD_COMMANDS = `# Inside ZIXU-CALLATOR/src/
gradle testDebugUnitTest

# 1. Compile genuine debug APK (direct install)
gradle assembleDebug
cp app/build/outputs/apk/debug/app-debug.apk ZIXU-CALLATOR.apk

# 2. Generate upload keystore (store safely, never commit)
keytool -genkeypair -v \\
  -keystore ~/zixu-upload-key.jks \\
  -alias zixu_upload -keyalg RSA -keysize 2048 -validity 10000

# 3. Compile Google Play release AAB
gradle bundleRelease
cp app/build/outputs/bundle/release/app-release.aab ZIXU-CALLATOR.aab`;

export function AndroidProjectView() {
  const [selectedId, setSelectedId] = useState(SOURCE_FILES[0].id);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const selectedFile =
    SOURCE_FILES.find((f) => f.id === selectedId) ?? SOURCE_FILES[0];

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1160px] px-4 pb-24 pt-4 sm:px-6 lg:pb-12 lg:pt-6">
      {/* Header + Icon showcase */}
      <div className="flex flex-col justify-between gap-6 rounded-3xl border border-slate-200/80 bg-[#F1F4F9] p-5 dark:border-white/[0.07] dark:bg-[#080A0E] sm:flex-row sm:items-center sm:p-7">
        <div className="flex items-start gap-4 sm:items-center">
          <img
            src="/src/assets/images/zixu_app_icon_1797954019441.jpg"
            alt="ZIXU CALLATOR Android App Icon"
            className="h-16 w-16 shrink-0 rounded-2xl border border-white/10 object-cover shadow-md sm:h-20 sm:w-20"
            referrerPolicy="no-referrer"
          />
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[#0B1220] dark:text-[#F4F7FB] sm:text-2xl">
              Android Studio Project
            </h1>
            <p className="mt-1 text-xs text-slate-600 dark:text-[#94A3B8] sm:text-sm">
              com.zixu.callator · Kotlin &amp; Jetpack Compose · API 24–35
            </p>
          </div>
        </div>

        <a
          href="/downloads/ZIXU-CALLATOR-android-source.zip"
          download="ZIXU-CALLATOR-android-source.zip"
          className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#0066CC] px-5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#0055AA] dark:bg-[#2E9BFF] dark:text-black dark:hover:bg-[#49A9FF]"
        >
          <Download className="h-4 w-4" />
          <span>Download Source ZIP</span>
        </a>
      </div>

      {/* Honest build limitation notice */}
      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-100">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
        <div className="space-y-1">
          <p className="font-semibold">
            APK &amp; AAB compilation unavailable in this web environment
          </p>
          <p className="text-xs leading-relaxed text-amber-800/90 dark:text-amber-100/80 sm:text-sm">
            This container runs Node.js without JDK 17 or the Android SDK, so binary{' '}
            <span className="font-mono">ZIXU-CALLATOR.apk</span> and{' '}
            <span className="font-mono">ZIXU-CALLATOR.aab</span> packages were not generated here
            and no placeholder files were created. Download the complete Android Studio project ZIP
            above to compile locally or via the included GitHub Actions workflow.
          </p>
        </div>
      </div>

      {/* Build commands */}
      <section className="mt-6 rounded-3xl border border-slate-200/80 bg-[#F1F4F9] p-5 dark:border-white/[0.07] dark:bg-[#080A0E] sm:p-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[#0B1220] dark:text-[#F4F7FB]">
            Build commands (Gradle &amp; release signing)
          </h2>
          <button
            type="button"
            onClick={() => void handleCopy('cmds', BUILD_COMMANDS)}
            className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-[#0066CC] dark:border-white/[0.08] dark:bg-[#14171E] dark:text-[#CBD5E1] cursor-pointer"
          >
            {copiedKey === 'cmds' ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copiedKey === 'cmds' ? 'Copied' : 'Copy commands'}</span>
          </button>
        </div>
        <pre className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4 font-mono text-xs leading-relaxed text-slate-800 dark:border-white/[0.06] dark:bg-black dark:text-[#CBD5E1]">
          {BUILD_COMMANDS}
        </pre>
      </section>

      {/* Source Explorer */}
      <section className="mt-6 overflow-hidden rounded-3xl border border-slate-200/80 bg-[#F1F4F9] dark:border-white/[0.07] dark:bg-[#080A0E]">
        <div className="grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)]">
          <div className="border-b border-slate-200 p-4 dark:border-white/[0.07] lg:border-b-0 lg:border-r">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-[#94A3B8]">
              <FolderOpen className="h-4 w-4" />
              <span>ZIXU-CALLATOR/</span>
            </div>
            <div className="space-y-1">
              {SOURCE_FILES.map((file) => {
                const active = file.id === selectedFile.id;
                const fileName = file.path.split('/').pop() ?? file.path;
                return (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => setSelectedId(file.id)}
                    className={`flex min-h-[40px] w-full items-center gap-2 rounded-xl px-3 text-left text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0066CC]/10 text-[#0066CC] dark:bg-[#2E9BFF]/15 dark:text-[#5EB2FF]'
                        : 'text-slate-700 hover:bg-slate-200/60 dark:text-[#CBD5E1] dark:hover:bg-white/[0.05]'
                    }`}
                  >
                    <FileCode2 className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate font-mono">{fileName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-white/[0.07]">
              <span className="truncate font-mono text-xs text-slate-600 dark:text-[#94A3B8]">
                {selectedFile.path}
              </span>
              <button
                type="button"
                onClick={() => void handleCopy(selectedFile.id, selectedFile.content)}
                className="flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#0066CC] dark:border-white/[0.08] dark:bg-[#14171E] dark:text-[#CBD5E1] cursor-pointer"
              >
                {copiedKey === selectedFile.id ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedKey === selectedFile.id ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="max-h-[420px] overflow-auto bg-white p-4 font-mono text-xs leading-relaxed text-slate-800 dark:bg-black dark:text-[#CBD5E1]">
              {selectedFile.content}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
