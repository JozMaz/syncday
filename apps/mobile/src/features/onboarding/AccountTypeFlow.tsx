import { AccountTypeStep } from './AccountTypeStep';
import { GroupSetupStep } from './GroupSetupStep';
import { ProStep } from './ProStep';
import { useAccountTypeFlow } from './useAccountTypeFlow';

/** Shown once after the profile step, including to accounts from before it existed. */
export function AccountTypeFlow() {
  const flow = useAccountTypeFlow();

  if (flow.step === 'group') {
    return (
      <GroupSetupStep
        type={flow.type}
        busy={flow.busy}
        error={flow.error}
        onCreate={(name, emails, practice) => void flow.createWithInvites(name, emails, practice)}
        onSkip={flow.skipGroup}
      />
    );
  }

  if (flow.step === 'pro') {
    return (
      <ProStep type={flow.type} onTryPro={() => flow.finish(true)} onDone={() => flow.finish(false)} />
    );
  }

  return (
    <AccountTypeStep
      value={flow.type}
      onChange={flow.setType}
      busy={flow.busy}
      onContinue={() => void flow.chooseType()}
    />
  );
}
