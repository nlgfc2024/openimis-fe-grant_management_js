// Disable due to core architecture
/* eslint-disable import/prefer-default-export */
import React from 'react';
import { FormattedMessage } from '@openimis/fe-core';
import flatten from 'flat';
import messages_en from './translations/en.json';
import { BusinessAppraisalTabLabel, BusinessAppraisalTabPanel } from './components/BusinessAppraisalTab';
import { UtilisationAssessmentTabLabel, UtilisationAssessmentTabPanel } from './components/UtilisationAssessmentTab';
import { PlanApprovalConfirmationPanel, PlanApprovalTaskPreview } from './components/PlanApprovalTask';
import { MODULE_NAME } from './constants';
import { PLAN_APPROVAL_TASK_SOURCE } from './util/beneficiaryGrant';

const DEFAULT_CONFIG = {
  translations: [{ key: 'en', messages: flatten(messages_en) }],
  'benefitPackage.TabPanel.label': [
    BusinessAppraisalTabLabel,
    UtilisationAssessmentTabLabel,
  ],
  'benefitPackage.TabPanel.panel': [
    BusinessAppraisalTabPanel,
    UtilisationAssessmentTabPanel,
  ],
  'tasksManagement.tasks': [{
    text: <FormattedMessage module={MODULE_NAME} id="task.title" />,
    tableHeaders: [],
    itemFormatters: [],
    taskSource: [PLAN_APPROVAL_TASK_SOURCE],
    previewComponent: PlanApprovalTaskPreview,
    confirmationPanel: PlanApprovalConfirmationPanel,
  }],
};

export const GrantManagementModule = (cfg) => ({ ...DEFAULT_CONFIG, ...cfg });
