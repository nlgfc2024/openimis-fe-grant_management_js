import React, { useState } from 'react';
import { Button } from '@material-ui/core';
import { DocumentViewer, useModulesManager, useTranslations } from '@openimis/fe-core';
import { MODULE_NAME } from '../constants';
import { businessPlanDocumentPath } from '../grantActions';

const PDF = 'application/pdf';

// Opens a stored business plan (always a PDF) in the core document viewer
function BusinessPlanDocumentButton({ documentId, filename, labelKey }) {
  const modulesManager = useModulesManager();
  const { formatMessage: t } = useTranslations(MODULE_NAME, modulesManager);
  const [open, setOpen] = useState(false);
  const documents = [{
    id: documentId,
    url: businessPlanDocumentPath(documentId),
    filename: filename || t('document.defaultFilename'),
    label: t('document.viewerTitle'),
    mimetype: PDF,
  }];

  return (
    <>
      <Button size="small" onClick={() => setOpen(true)}>
        {t(labelKey)}
      </Button>
      <DocumentViewer
        documents={documents}
        index={open ? 0 : null}
        onIndexChange={() => {}}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

export default BusinessPlanDocumentButton;
