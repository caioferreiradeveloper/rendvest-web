import { useEffect, useRef } from 'react';
import { ShieldCheck } from 'lucide-react';
import './CookiePolicy.scss';

export default function CookiePolicyPage() {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  return (
    <main className="container cookie-policy">
      <article>
        <header>
          <span className="cookie-policy__icon" aria-hidden="true"><ShieldCheck size={24} /></span>
          <h1 ref={headingRef} tabIndex={-1}>Política de Cookies</h1>
          <p>Saiba o que o Rendvest guarda no seu navegador e para que essas informações servem.</p>
        </header>

        <section>
          <h2>Cookies essenciais</h2>
          <p>Cookies são pequenos arquivos que o navegador guarda e envia de volta ao site para que ele possa reconhecer sua sessão e proteger suas ações.</p>
          <dl>
            <div>
              <dt>Acesso</dt>
              <dd>O cookie <code>access_token</code> identifica sua sessão nas áreas que exigem login.</dd>
            </div>
            <div>
              <dt>Renovação da sessão</dt>
              <dd>O cookie <code>refresh_token</code> permite renovar seu acesso durante a sessão.</dd>
            </div>
            <div>
              <dt>Proteção de formulários</dt>
              <dd>O cookie <code>csrftoken</code> ajuda a impedir que outros sites enviem solicitações em seu nome.</dd>
            </div>
          </dl>
        </section>

        <section>
          <h2>Confirmação do aviso</h2>
          <p>Ao selecionar “Entendi”, sua confirmação fica salva no armazenamento local deste navegador. Isso evita que o aviso apareça a cada visita.</p>
        </section>

        <section>
          <h2>Como gerenciar esses dados</h2>
          <p>Você pode excluir cookies e dados do site nas configurações do seu navegador. Ao excluir os cookies de sessão, será preciso entrar novamente. Ao excluir o armazenamento local, o aviso voltará a aparecer.</p>
        </section>
      </article>
    </main>
  );
}
