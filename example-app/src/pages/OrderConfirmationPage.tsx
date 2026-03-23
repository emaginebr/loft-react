import { Link, useParams } from 'react-router-dom';
import { useStore } from 'lofn-react';
import { Hexagon, CheckCircle, Mail, ArrowLeft, Loader2 } from 'lucide-react';
import { storeRoute } from '../lib/constants';

export default function OrderConfirmationPage() {
  const { storeSlug } = useParams<{ storeSlug: string }>();
  const { currentStore } = useStore();

  if (!currentStore) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
      </div>
    );
  }

  return (
    <div className="grain min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card/80 backdrop-blur-xl border-b border-border sticky top-0 z-40">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-14">
            <Link to={storeRoute(storeSlug!)} className="flex items-center gap-2.5">
              <Hexagon className="w-5 h-5 text-amber-500" strokeWidth={2.5} />
              <span className="text-[15px] font-semibold tracking-tight text-foreground">
                {currentStore.name}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="container mx-auto px-4 py-16 flex items-center justify-center">
        <div className="max-w-md w-full text-center animate-fade-in">
          <div className="w-20 h-20 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-8">
            <CheckCircle className="w-10 h-10 text-emerald-500" />
          </div>

          <h1 className="font-display text-3xl text-foreground mb-3">
            Pedido recebido!
          </h1>

          <p className="text-muted-foreground mb-8 leading-relaxed">
            Sua compra esta sendo processada. Em breve voce recebera um e-mail com os detalhes do seu pedido.
          </p>

          <div className="p-4 rounded-xl bg-card border border-border mb-8">
            <div className="flex items-center justify-center gap-3 text-sm text-muted-foreground">
              <Mail className="w-5 h-5 text-amber-500 shrink-0" />
              <span>Fique de olho na sua caixa de entrada</span>
            </div>
          </div>

          <Link
            to={storeRoute(storeSlug!)}
            className="inline-flex items-center gap-2 px-6 py-3 bg-amber-500 text-noir-950 font-semibold rounded-xl hover:bg-amber-400 active:scale-[0.98] transition-all text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para a loja
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-border mt-16">
        <div className="container mx-auto px-4 py-8 text-center text-[13px] text-muted-foreground">
          <p>2026 {currentStore.name} — Powered by Lofn</p>
        </div>
      </footer>
    </div>
  );
}
