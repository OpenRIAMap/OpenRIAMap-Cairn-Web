// Historical entry point retained for existing editors and integrations.
export {
  workflowConditionMatches, workflowCaptureSlots, workflowDerivedPointTokens,
  workflowOutputAssemblyOrder, isSafeWorkflowTarget, parseWorkflowExpression,
  workflowExpressionTokens, evaluateWorkflowExpression, formatWorkflowExpression,
  type WorkflowExpression, WORKFLOW_FUNCTIONS, WORKFLOW_SYSTEM_TOKENS,
  PROTECTED_WORKFLOW_TARGETS,
} from '#cairn/workflow';
