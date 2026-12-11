import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CircularProgress, Grid, Input, Typography,
} from '@material-ui/core';
import {
  Autocomplete, NumberInput, PublishedComponent, TextAreaInput, TextInput, useModulesManager, useTranslations,
} from '@openimis/fe-core';
import {
  BUSINESS_APPRAISAL_TAB_VALUE, MODULE_NAME, RIGHT_PLAN_APPROVAL, RIGHT_PLANS_AND_GRANTS,
} from '../constants';
import {
  allowedGrantTypes, APPRAISAL_INPUT_KEYS, APPROVED, computeProposal, IN_KIND_TYPES, inKindTypeFilledFromGrant,
  pickKeys, BUSINESS_PLAN_DOCUMENT_KEY, recordsGrantPerBeneficiary, REJECTED, trancheAmountKey,
} from '../util/beneficiaryGrant';
import { uploadBusinessPlanDocument } from '../grantActions';
import BusinessPlanDocumentButton from './BusinessPlanDocumentButton';
import {
  canSeeGrantTabs, errorText, GrantTabForm, GrantTabLabel, useBeneficiaryJsonExt, useGrantTabStyles,
} from './beneficiaryGrant/BeneficiaryJsonExtForm';

export function BusinessAppraisalTabLabel(props) {
  return (
    <GrantTabLabel {...props} tabValue={BUSINESS_APPRAISAL_TAB_VALUE} labelKey="tab.businessAppraisal" />
  );
}

const fieldLabel = (key) => `field.${key}`;
const MAX_BUSINESS_PLAN_BYTES = 25 * 1024 * 1024;
// PDF only, so every business plan can be previewed in the browser.
const BUSINESS_PLAN_EXTENSIONS = ['pdf'];

function BusinessPlanDocumentField({ beneficiaryId, isGroup, value, readOnly, canView, error, onChange, t }) {
  const input = useRef(null);
  const currentTarget = useRef({ beneficiaryId, isGroup });
  const onChangeRef = useRef(onChange);
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(null);
  const [uploadError, setUploadError] = useState(null);
  currentTarget.current = { beneficiaryId, isGroup };
  onChangeRef.current = onChange;

  useEffect(() => {
    setUploading(false);
    setUploaded(null);
    setUploadError(null);
    if (input.current) input.current.value = '';
  }, [beneficiaryId, isGroup]);

  useEffect(() => {
    if (uploaded && uploaded.id !== value) setUploaded(null);
  }, [value, uploaded]);

  const chooseFile = async (file) => {
    if (!file) return;
    const extension = file.name.split('.').pop().toLowerCase();
    if (!BUSINESS_PLAN_EXTENSIONS.includes(extension)) {
      setUploadError(t('document.invalidType'));
      if (input.current) input.current.value = '';
      return;
    }
    if (file.size <= 0 || file.size > MAX_BUSINESS_PLAN_BYTES) {
      setUploadError(t('document.invalidSize'));
      if (input.current) input.current.value = '';
      return;
    }

    const target = { ...currentTarget.current };
    setUploading(true);
    setUploaded(null);
    setUploadError(null);
    onChangeRef.current(null);
    try {
      const result = await uploadBusinessPlanDocument({ ...target, file });
      if (currentTarget.current.beneficiaryId !== target.beneficiaryId
          || currentTarget.current.isGroup !== target.isGroup) return;
      onChangeRef.current(result.document_id);
      setUploaded({ id: result.document_id, filename: result.filename });
    } catch (uploadFailure) {
      if (currentTarget.current.beneficiaryId === target.beneficiaryId
          && currentTarget.current.isGroup === target.isGroup) {
        setUploadError(uploadFailure.message || t('document.uploadFailed'));
        if (input.current) input.current.value = '';
      }
    } finally {
      if (currentTarget.current.beneficiaryId === target.beneficiaryId
          && currentTarget.current.isGroup === target.isGroup) setUploading(false);
    }
  };

  return (
    <Grid item xs={12}>
      <Typography variant="caption" color="textSecondary">
        {t(fieldLabel(BUSINESS_PLAN_DOCUMENT_KEY))}
      </Typography>
      <Grid container alignItems="center" spacing={1}>
        <Grid item>
          <Input
            inputRef={input}
            type="file"
            inputProps={{ accept: '.pdf, application/pdf' }}
            disabled={readOnly || uploading}
            onChange={(event) => chooseFile(event.target.files?.[0])}
          />
        </Grid>
        {uploading && (
          <>
            <Grid item><CircularProgress size={18} /></Grid>
            <Grid item><Typography variant="body2">{t('document.uploading')}</Typography></Grid>
          </>
        )}
        {value && canView && uploaded?.id !== value && (
          <Grid item>
            <Typography variant="body2">{t('document.attached')}</Typography>
          </Grid>
        )}
        {value && canView && (
          <Grid item>
            <BusinessPlanDocumentButton
              documentId={value}
              filename={uploaded?.id === value ? uploaded.filename : null}
              labelKey="document.view"
            />
          </Grid>
        )}
        <Grid item xs={12}>
          <Typography variant="caption" color="textSecondary">
            {t('document.acceptedTypes')}
          </Typography>
        </Grid>
      </Grid>
      {(uploadError || error) && (
        <Typography variant="body2" color="error" role="alert">
          {uploadError || error}
        </Typography>
      )}
    </Grid>
  );
}

export function BusinessAppraisalTabPanel({
  value, rights = [], beneficiary, groupBeneficiaries, benefitPlan,
}) {
  const classes = useGrantTabStyles();
  const modulesManager = useModulesManager();
  const { formatMessage: t, formatMessageWithValues, formatDateFromISO } = useTranslations(MODULE_NAME, modulesManager);
  const form = useBeneficiaryJsonExt({
    beneficiary,
    groupBeneficiaries,
    inputKeys: APPRAISAL_INPUT_KEYS,
    mutationLabel: t('mutationLabel'),
    withApproval: true,
  });
  const { saved, change, pending } = form;
  // While an approval waits, the tab shows what was submitted.
  const draft = pending ? pickKeys({ ...saved, ...pending.incomingData }, APPRAISAL_INPUT_KEYS) : form.draft;
  const { proposal, errors } = useMemo(
    () => computeProposal({ saved, draft, benefitPlan }),
    [saved, draft, benefitPlan],
  );

  if (!form.target || !canSeeGrantTabs(rights, modulesManager)) return null;

  // Submitting needs only the plans-and-grants right; the approval records the rest.
  const readOnly = !rights.includes(RIGHT_PLANS_AND_GRANTS) || Boolean(pending) || form.saving;
  const canViewDocument = rights.includes(RIGHT_PLANS_AND_GRANTS)
    || (rights.includes(RIGHT_PLAN_APPROVAL) && !pending);
  const allowed = allowedGrantTypes(benefitPlan);
  const typeOptions = allowed.map((type) => ({ id: type, label: t(`grantType.${type}`) }));
  const selected = Array.isArray(draft.grant_types) ? allowed.filter((type) => draft.grant_types.includes(type)) : [];
  // Equipment only or Service only: the amount is the grant amount.
  const filledType = inKindTypeFilledFromGrant(selected);
  const dirty = !pending && Object.keys(proposal).length > 0;
  // Errors show once the user changes something, not on a record still to be appraised.
  const error = (key) => (!readOnly && dirty ? errorText(errors, key, t, formatMessageWithValues) : null);
  const status = saved.business_plan_status;
  const banner = pending && formatMessageWithValues('pendingApproval', {
    submittedBy: pending.submittedBy || '-',
    submittedOn: pending.submittedOn ? formatDateFromISO(pending.submittedOn) : '-',
  });

  return (
    <GrantTabForm
      value={value}
      tabValue={BUSINESS_APPRAISAL_TAB_VALUE}
      readOnly={readOnly}
      banner={banner}
      dirty={dirty}
      valid={!Object.keys(errors).length}
      saving={form.saving}
      notice={form.notice}
      actionLabel="submit"
      onSave={() => form.submit(proposal, t)}
      formatMessage={t}
    >
      {recordsGrantPerBeneficiary(benefitPlan) && (
        <>
          <Grid item xs={4} className={classes.item}>
            <Autocomplete
              multiple
              required
              readOnly={readOnly}
              label={t(fieldLabel('grant_types'))}
              withPlaceholder={false}
              filterSelectedOptions
              options={typeOptions}
              value={typeOptions.filter((option) => selected.includes(option.id))}
              onChange={(chosen) => change('grant_types', (chosen || []).map((option) => option.id))}
              onInputChange={() => {}}
            />
          </Grid>
          <Grid item xs={4} className={classes.item}>
            <NumberInput
              module={MODULE_NAME}
              label={fieldLabel('approved_grant_amount')}
              required
              min={0}
              readOnly={readOnly}
              value={draft.approved_grant_amount ?? ''}
              error={error('approved_grant_amount')}
              onChange={(amount) => change('approved_grant_amount', amount)}
            />
          </Grid>
          {IN_KIND_TYPES.filter((type) => selected.includes(type)).map((type) => {
            const key = trancheAmountKey(1, type);
            const filled = type === filledType;
            return (
              <Grid item xs={4} className={classes.item} key={key}>
                <NumberInput
                  module={MODULE_NAME}
                  label={fieldLabel(`${type.toLowerCase()}_amount`)}
                  required={!filled}
                  min={0}
                  displayZero
                  readOnly={readOnly || filled}
                  value={(filled ? draft.approved_grant_amount : draft[key]) ?? ''}
                  error={filled ? null : error(key) || error('inKind')}
                  helperText={filled ? t('field.amountFromGrant') : undefined}
                  onChange={(amount) => change(key, amount)}
                />
              </Grid>
            );
          })}
        </>
      )}
      <BusinessPlanDocumentField
        beneficiaryId={form.target.id}
        isGroup={Boolean(groupBeneficiaries)}
        value={draft[BUSINESS_PLAN_DOCUMENT_KEY]}
        readOnly={readOnly}
        canView={canViewDocument}
        error={error(BUSINESS_PLAN_DOCUMENT_KEY)}
        onChange={(documentId) => change(BUSINESS_PLAN_DOCUMENT_KEY, documentId)}
        t={t}
      />
      <Grid item xs={4} className={classes.item}>
        <TextInput
          module={MODULE_NAME}
          label={fieldLabel('business_plan_status')}
          readOnly
          value={status ? t(`status.${status}`) : ''}
        />
      </Grid>
      {status === APPROVED && (
        <>
          <Grid item xs={4} className={classes.item}>
            <PublishedComponent
              pubRef="core.DatePicker"
              module={MODULE_NAME}
              label={fieldLabel('plan_approved_on')}
              readOnly
              value={saved.plan_approved_on || null}
              onChange={() => {}}
            />
          </Grid>
          <Grid item xs={4} className={classes.item}>
            <TextInput module={MODULE_NAME} label={fieldLabel('plan_approved_by')} readOnly
              value={saved.plan_approved_by ?? ''} />
          </Grid>
        </>
      )}
      {status === REJECTED && (
        <Grid item xs={12} className={classes.item}>
          <TextAreaInput module={MODULE_NAME} label={fieldLabel('plan_rejection_reason')} readOnly rows={2}
            value={saved.plan_rejection_reason ?? ''} />
        </Grid>
      )}
    </GrantTabForm>
  );
}
