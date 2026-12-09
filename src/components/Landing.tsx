import "../landing/landing.css";
import { Audiences } from "../landing/Audiences";
import { Courses } from "../landing/Courses";
import { CtaBand } from "../landing/CtaBand";
import { DeployGrid } from "../landing/DeployGrid";
import { ImpactStats } from "../landing/ImpactStats";
import { SiteFooter } from "../landing/SiteFooter";
import { SiteHeader } from "../landing/SiteHeader";
import { SocialProofMarquee } from "../landing/SocialProofMarquee";
import { StormHero } from "../landing/StormHero";
import { TechnologyPartnerBlock } from "../landing/TechnologyPartnerBlock";
import { WorkCollaborationsSection } from "../landing/WorkCollaborationsSection";

type Props = {
  appName: string;
  onLoginClick: () => void;
};

export default function Landing({ appName, onLoginClick }: Props) {
  return (
    <div className="lv" id="top">
      <SiteHeader onLoginClick={onLoginClick} />
      <main>
        <StormHero />
        <ImpactStats />
        <DeployGrid />
        <TechnologyPartnerBlock />
        <Audiences />
        <Courses onBuy={onLoginClick} />
        <WorkCollaborationsSection />
        <SocialProofMarquee />
        <CtaBand />
      </main>
      <SiteFooter appName={appName} />
    </div>
  );
}
