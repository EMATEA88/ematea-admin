
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserRound,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";
import { api } from "../../services/api";
import toast from "react-hot-toast";

export default function AdminLogin() {
  const navigate = useNavigate();

  const [inputIdentifier, setInputIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  function normalizePhone(value: string) {
    if (!value) return value;

    let numbers = value.replace(/\D/g, "");

    if (numbers.startsWith("244")) {
      numbers = numbers.slice(3);
    }

    if (numbers.startsWith("0")) {
      numbers = numbers.slice(1);
    }

    return `+244${numbers}`;
  }

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    try {
      setLoading(true);

      const isEmail = inputIdentifier.includes("@");

      const identifier = isEmail
        ? inputIdentifier.toLowerCase().trim()
        : normalizePhone(inputIdentifier);

      const { data } = await api.post("/auth/login", {
        identifier,
        password,
      });

      if (data.user?.role !== "ADMIN") {
        toast.error("Acesso restrito a administradores.");
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.user.role);

      toast.success("Bem-vindo ao Painel EMATEA!");

      navigate("/admin", { replace: true });
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          "Credenciais inválidas ou erro de conexão."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-[#080D12] px-4 py-10">

      {/* FUNDO DECORATIVO */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-cyan-500/[0.06] blur-[120px]" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-teal-500/[0.05] blur-[120px]" />

        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.15) 1px, transparent 1px)",
            backgroundSize: "45px 45px",
          }}
        />
      </div>

      {/* CONTEÚDO */}
      <div className="relative z-10 w-full max-w-[420px]">

        {/* IDENTIDADE EMATEA */}
        <div className="flex flex-col items-center mb-8">
          <div className="relative mb-4">
            <div className="absolute inset-0 rounded-full bg-cyan-400/20 blur-xl" />

            <div className="relative w-[82px] h-[82px] rounded-full bg-white border border-cyan-400/20 shadow-xl shadow-cyan-500/10 overflow-hidden flex items-center justify-center">
              <img
                src="/logo-ematea.png"
                alt="Logotipo EMATEA"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <h1 className="text-white text-2xl font-extrabold tracking-[0.16em]">
            EMATEA
          </h1>

          <p className="text-cyan-400/80 text-[10px] font-bold uppercase tracking-[0.25em] mt-1">
            Admin Control
          </p>
        </div>

        {/* CARTÃO DE LOGIN */}
        <div className="bg-[#101B23]/95 border border-[#263945] rounded-2xl shadow-2xl shadow-black/40 p-7 sm:p-8 backdrop-blur-xl">

          {/* CABEÇALHO */}
          <div className="mb-8">
            <h2 className="text-white text-2xl font-bold">
              PAINEL ADMINISTRATIVO
            </h2>
          </div>

          {/* FORMULÁRIO */}
          <form onSubmit={handleLogin} className="space-y-5">

            {/* IDENTIFICADOR */}
            <div>
              <label
                htmlFor="admin-identifier"
                className="block text-slate-300 text-xs font-semibold mb-2"
              >
                E-mail ou telefone
              </label>

              <div className="relative">
                <UserRound
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  id="admin-identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="Introduza o seu e-mail ou telefone"
                  className="w-full h-[52px] bg-[#0A141C] border border-[#2A3B48] focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/10 text-white text-sm rounded-xl pl-12 pr-4 outline-none transition-all placeholder:text-slate-600"
                  value={inputIdentifier}
                  onChange={(e) => setInputIdentifier(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            </div>

            {/* PALAVRA-PASSE */}
            <div>
              <label
                htmlFor="admin-password"
                className="block text-slate-300 text-xs font-semibold mb-2"
              >
                Palavra-passe
              </label>

              <div className="relative">
                <LockKeyhole
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Introduza a sua palavra-passe"
                  className="w-full h-[52px] bg-[#0A141C] border border-[#2A3B48] focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/10 text-white text-sm rounded-xl pl-12 pr-12 outline-none transition-all placeholder:text-slate-600"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-cyan-400 transition-colors"
                  aria-label={
                    showPassword
                      ? "Ocultar palavra-passe"
                      : "Mostrar palavra-passe"
                  }
                >
                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            {/* BOTÃO */}
            <button
              type="submit"
              disabled={loading}
              className="group w-full h-[52px] mt-2 flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 disabled:opacity-60 disabled:cursor-not-allowed text-[#061218] font-bold text-sm rounded-xl shadow-lg shadow-cyan-500/10 hover:shadow-cyan-400/20 transition-all duration-200"
            >
              {loading ? (
                <>
                  <span className="w-5 h-5 border-2 border-[#061218]/30 border-t-[#061218] rounded-full animate-spin" />
                  A autenticar...
                </>
              ) : (
                <>
                  Entrar
                  <ArrowRight
                    size={18}
                    className="group-hover:translate-x-1 transition-transform"
                  />
                </>
              )}
            </button>
          </form>
        </div>

        {/* RODAPÉ */}
        <div className="text-center mt-7 space-y-2">
          <p className="text-slate-500 text-xs">
            © {new Date().getFullYear()} EMATEA
          </p>

          <p className="text-slate-600 text-[10px]">
            Comércio e Prestação de Serviços
          </p>
        </div>
      </div>
    </div>
  );
}
