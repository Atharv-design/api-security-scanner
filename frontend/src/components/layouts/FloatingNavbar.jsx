import { useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { FloatingNav } from "@/components/ui/floating-navbar";
import { useAuth } from "../../contexts/AuthContext";
import {
  LayoutGrid,
  Scan,
  ShieldAlert,
  SquareActivity,
  History,
  Brain,
  LogOut,
} from "lucide-react";
import AskAIMiniChat from "./AskAIMiniChat";

const menuItems = [
  { name: "Overview", path: "/", icon: LayoutGrid },
  { name: "API Discovery", path: "/inventory", icon: Scan },
  { name: "Vulnerabilities", path: "/vulnerabilities", icon: ShieldAlert },
  { name: "Security Testing", path: "/scans", icon: SquareActivity },
  { name: "Scan History", path: "/history", icon: History },
];

export default function FloatingNavbar() {
  const location = useLocation();
  const { currentUser, user, logout } = useAuth();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showAskAI, setShowAskAI] = useState(false);

  const userEmail = currentUser?.email || user?.email || "No Email";

  const navItems = [
    ...menuItems.map((item) => {
      const Icon = item.icon;
      return {
        name: item.name,
        link: item.path,
        active: !showAskAI && location.pathname === item.path,
        icon: <Icon className="h-4 w-4 shrink-0" />,
      };
    }),
    {
      name: "Ask AI",
      link: "#ask-ai",
      active: showAskAI,
      icon: <Brain className="h-4 w-4 shrink-0 text-[#BC6FF1]" />,
      onClick: () => setShowAskAI((prev) => !prev),
    },
  ];

  const logoutAction = (
    <button
      type="button"
      onClick={() => setShowLogoutModal(true)}
      className="relative flex cursor-pointer items-center gap-1.5 rounded-full border border-[#BC6FF1]/35 bg-[#52057B]/35 px-3.5 py-1.5 text-xs font-semibold text-white transition-all hover:border-[#BC6FF1]/70 hover:bg-[#892CDC]/45"
    >
      <LogOut className="h-3.5 w-3.5 text-[#BC6FF1]" />
      <span className="hidden sm:inline">Logout</span>
      <span className="absolute inset-x-0 -bottom-px mx-auto h-px w-1/2 bg-gradient-to-r from-transparent via-[#BC6FF1] to-transparent" />
    </button>
  );

  return (
    <>
      <FloatingNav navItems={navItems} rightAction={logoutAction} />
      <AskAIMiniChat open={showAskAI} onClose={() => setShowAskAI(false)} />

      {showLogoutModal &&
        createPortal(
          <div
            onClick={() => {
              if (!isLoggingOut) setShowLogoutModal(false);
            }}
            style={{
              position: "fixed",
              inset: 0,
              backgroundColor: "rgba(0, 0, 0, 0.78)",
              backdropFilter: "blur(8px)",
              WebkitBackdropFilter: "blur(8px)",
              zIndex: 99999,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: "390px",
                background: "linear-gradient(165deg, #160324 0%, #000000 100%)",
                border: "1px solid rgba(188, 111, 241, 0.45)",
                borderRadius: "18px",
                padding: "28px 24px",
                boxShadow:
                  "0 24px 70px rgba(0, 0, 0, 0.85), 0 0 36px rgba(137, 44, 220, 0.35)",
                textAlign: "center",
                fontFamily: "var(--font-ui, 'Inter', sans-serif)",
              }}
            >
              {isLoggingOut ? (
                <div style={{ padding: "12px 0" }}>
                  <div style={{ fontSize: "54px", lineHeight: 1.1, marginBottom: "12px" }}>
                    😢
                  </div>
                  <div style={{ color: "#FFFFFF", fontSize: "18px", fontWeight: 800 }}>
                    Sad to see you go...
                  </div>
                  <div style={{ color: "#BC6FF1", fontSize: "13px", marginTop: "6px" }}>
                    Signing you out safely 😢
                  </div>
                </div>
              ) : (
                <>
                  <div
                    style={{
                      width: "52px",
                      height: "52px",
                      borderRadius: "14px",
                      background: "rgba(82, 5, 123, 0.5)",
                      border: "1px solid rgba(188, 111, 241, 0.45)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      margin: "0 auto 14px",
                    }}
                  >
                    <LogOut size={22} color="#BC6FF1" />
                  </div>
                  <h3
                    style={{
                      color: "#FFFFFF",
                      fontSize: "18px",
                      fontWeight: 800,
                      margin: "0 0 8px",
                    }}
                  >
                    Do you really want to logout?
                  </h3>
                  <p
                    style={{
                      color: "#BC6FF1",
                      fontSize: "13px",
                      lineHeight: 1.5,
                      margin: "0 0 22px",
                    }}
                  >
                    You are currently signed in as{" "}
                    <span style={{ color: "#FFFFFF", fontWeight: 600 }}>{userEmail}</span>.
                  </p>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <button
                      onClick={() => setShowLogoutModal(false)}
                      style={{
                        flex: 1,
                        height: "42px",
                        borderRadius: "10px",
                        border: "1px solid rgba(188, 111, 241, 0.35)",
                        background: "rgba(82, 5, 123, 0.3)",
                        color: "#FFFFFF",
                        fontSize: "13.5px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={async () => {
                        setIsLoggingOut(true);
                        toast("Sad to see you go 😢", { icon: "😢" });
                        setTimeout(async () => {
                          try {
                            await logout();
                          } catch (error) {
                            console.error(error);
                            setIsLoggingOut(false);
                            setShowLogoutModal(false);
                          }
                        }, 850);
                      }}
                      style={{
                        flex: 1,
                        height: "42px",
                        borderRadius: "10px",
                        border: "none",
                        background: "linear-gradient(135deg, #52057B, #892CDC, #BC6FF1)",
                        color: "#FFFFFF",
                        fontSize: "13.5px",
                        fontWeight: 700,
                        cursor: "pointer",
                        boxShadow: "0 6px 20px rgba(137, 44, 220, 0.4)",
                      }}
                    >
                      Yes, Logout 😢
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
