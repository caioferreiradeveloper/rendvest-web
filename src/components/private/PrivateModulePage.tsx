import type { ReactNode } from 'react';
import { privateModules, type PrivateModuleKey } from '@config/privateModules';
import './PrivateModulePage.scss';

interface PrivateModulePageProps {
  moduleKey: PrivateModuleKey;
  children?: ReactNode;
}

export default function PrivateModulePage({
  moduleKey,
  children,
}: PrivateModulePageProps) {
  const module = privateModules[moduleKey];
  const ModuleIcon = module.icon;

  return (
    <main className="private-module-page">
      <div className="private-module-page__heading">
        <span className="private-module-page__icon">
          <ModuleIcon size="var(--icon-size-22)" strokeWidth={1.8} aria-hidden="true" />
        </span>
        <div className="private-module-page__title">
          <span className="eyebrow">Módulo financeiro</span>
          <h1>{module.title}</h1>
          <p>{module.description}</p>
        </div>
      </div>
      {children}
    </main>
  );
}
